import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { addLotteryTickets, addReferralCommission, collectMining, completeTask, createClaim, createPremiumSubscription, createReferral, createWallet, getActiveMiningSession, getActivePremium, getActiveTasks, getAdminSetting, getAdminStats, getAllWithdrawals, getClaimHistory, getCompletedTaskIds, getDb, getLeaderboard, getMyLotteryTickets, getMyPurchases, getOrCreateLotteryDraw, getPendingWithdrawals, getReferralsByCode, getShopItem, getShopItems, getUserByOpenId, getWalletByAddress, getWalletByUserId, purchaseShopItem, seedShopItems, seedTasks, setAdminSetting, startMiningSession, stopMiningSession, updateWalletBalance, updateWalletLastClaim, updateWithdrawalStatus, upsertUser, } from "./db";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { wallets, withdrawalRequests, shopItems, tasks, autosurfSessions } from "../drizzle/schema";
import { eq, desc, and } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { sendNotikNotification, NotikTemplates } from "./notik";
// ─── Constants ─────────────────────────────────────────────────────────────────
const CLAIM_COOLDOWN_MS = 4 * 60 * 60 * 1000; // 4 hours
const BASE_CLAIM_AMOUNT = 0.5; // POL
const REFERRAL_COMMISSION_RATE = 0.1; // 10%
const PREMIUM_PRICE = 5; // POL/month
const PREMIUM_MULTIPLIER = 2;
const MINING_RATE_PER_HOUR = 0.05; // POL/hour
const LOTTERY_TICKET_PRICE = 0.1; // POL
// ─── Helper: get or create wallet ─────────────────────────────────────────────
async function getOrCreateWallet(userId, address, referredBy) {
    let wallet = await getWalletByAddress(address);
    if (!wallet) {
        const referralCode = nanoid(10).toUpperCase();
        wallet = await createWallet({ userId, address, referralCode, referredBy });
        if (referredBy) {
            await createReferral(referredBy, address);
        }
        // Seed shop & tasks on first wallet creation
        await seedShopItems();
        await seedTasks();
    }
    return wallet;
}
// ─── Wallet Router ─────────────────────────────────────────────────────────────
const walletRouter = router({
    connect: publicProcedure
        .input(z.object({ address: z.string().length(42), referredBy: z.string().optional() }))
        .mutation(async ({ input, ctx }) => {
        // Create a pseudo-user based on wallet address
        const openId = `wallet_${input.address.toLowerCase()}`;
        await upsertUser({ openId, name: input.address.slice(0, 8) + "...", loginMethod: "metamask" });
        const user = await getUserByOpenId(openId);
        if (!user)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const wallet = await getOrCreateWallet(user.id, input.address, input.referredBy);
        const premium = wallet ? await getActivePremium(wallet.id) : null;
        // Set session cookie
        const { SignJWT } = await import("jose");
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "polyfaucet-secret");
        const token = await new SignJWT({ openId, appId: process.env.VITE_APP_ID || "polfaucet-app", name: "User", walletAddress: input.address })
            .setProtectedHeader({ alg: "HS256" })
            .setExpirationTime("30d")
            .sign(secret);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
        return { wallet, user, isPremium: !!premium };
    }),
    me: publicProcedure.query(async ({ ctx }) => {
        if (!ctx.user)
            return null;
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return null;
        const premium = await getActivePremium(wallet.id);
        const miningSession = await getActiveMiningSession(wallet.id);
        return { wallet, user: ctx.user, isPremium: !!premium, premiumExpiry: premium?.expiresAt, miningActive: !!miningSession };
    }),
    disconnect: protectedProcedure.mutation(({ ctx }) => {
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
        return { success: true };
    }),
});
// ─── Faucet Router ─────────────────────────────────────────────────────────────
const faucetRouter = router({
    status: publicProcedure
        .input(z.object({ address: z.string() }))
        .query(async ({ input }) => {
        const wallet = await getWalletByAddress(input.address);
        if (!wallet)
            return { canClaim: false, nextClaimAt: null, cooldownMs: CLAIM_COOLDOWN_MS };
        const lastClaim = wallet.lastClaimAt;
        if (!lastClaim)
            return { canClaim: true, nextClaimAt: null, cooldownMs: CLAIM_COOLDOWN_MS };
        const nextClaimAt = new Date(lastClaim.getTime() + CLAIM_COOLDOWN_MS);
        const canClaim = Date.now() >= nextClaimAt.getTime();
        return { canClaim, nextClaimAt, cooldownMs: CLAIM_COOLDOWN_MS };
    }),
    claim: protectedProcedure.mutation(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND", message: "Wallet not found" });
        // Check cooldown
        if (wallet.lastClaimAt) {
            const nextClaimAt = new Date(wallet.lastClaimAt.getTime() + CLAIM_COOLDOWN_MS);
            if (Date.now() < nextClaimAt.getTime()) {
                throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Next claim at ${nextClaimAt.toISOString()}` });
            }
        }
        // Calculate amount
        const premium = await getActivePremium(wallet.id);
        const multiplier = premium ? PREMIUM_MULTIPLIER : Number(wallet.rewardMultiplier);
        const streak = wallet.claimStreak + 1;
        const streakBonus = Math.min(streak * 0.01, 0.5); // up to 50% streak bonus
        const isWeekend = [0, 6].includes(new Date().getDay());
        const weekendBonus = isWeekend ? 0.2 : 0;
        const baseAmount = BASE_CLAIM_AMOUNT * multiplier;
        const bonusAmount = (streakBonus + weekendBonus) * BASE_CLAIM_AMOUNT;
        const totalAmount = baseAmount + bonusAmount;
        // Create claim
        const claim = await createClaim({
            walletId: wallet.id,
            amount: totalAmount,
            bonusAmount,
            bonusType: isWeekend ? "weekend" : streak > 1 ? "streak" : undefined,
        });
        // Update wallet
        await updateWalletBalance(wallet.id, totalAmount);
        await updateWalletLastClaim(wallet.id, streak);
        // Add lottery ticket
        const today = new Date().toISOString().split("T")[0];
        await getOrCreateLotteryDraw(today);
        await addLotteryTickets(wallet.id, today, 1, "claim");
        // Referral commissions
        if (wallet.referredBy) {
            const commission = totalAmount * REFERRAL_COMMISSION_RATE;
            const referrerWallet = await getWalletByAddress(wallet.referredBy);
            if (referrerWallet) {
                await addReferralCommission({
                    referrerCode: wallet.referredBy,
                    referredAddress: wallet.address,
                    claimId: claim.id,
                    amount: commission,
                    level: 1,
                });
                await updateWalletBalance(referrerWallet.id, commission, false);
            }
        }
        // Send Notik notification
        sendNotikNotification({
            ...NotikTemplates.claimSuccess(totalAmount),
            userId: String(ctx.user.id),
        }).catch(() => { });
        // If referrer, notify them too
        if (wallet.referredBy) {
            const commission = totalAmount * REFERRAL_COMMISSION_RATE;
            const referrerWallet = await getWalletByAddress(wallet.referredBy);
            if (referrerWallet) {
                sendNotikNotification({
                    ...NotikTemplates.referralJoined(wallet.address.slice(0, 8) + "..."),
                    userId: String(referrerWallet.userId),
                }).catch(() => { });
            }
        }
        return { amount: totalAmount, bonusAmount, streak, claim };
    }),
    history: protectedProcedure
        .input(z.object({ limit: z.number().min(1).max(100).default(20) }))
        .query(async ({ ctx, input }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return [];
        return getClaimHistory(wallet.id, input.limit);
    }),
});
// ─── Referral Router ───────────────────────────────────────────────────────────
const referralRouter = router({
    myStats: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const referrals = await getReferralsByCode(wallet.referralCode);
        const totalCommission = referrals.reduce((sum, r) => sum + Number(r.commissionEarned), 0);
        return {
            referralCode: wallet.referralCode,
            referralLink: `${process.env.VITE_FRONTEND_FORGE_API_URL ? "" : ""}/?ref=${wallet.referralCode}`,
            totalReferrals: referrals.length,
            totalCommission,
            referrals,
        };
    }),
    leaderboard: publicProcedure.query(async () => {
        const db = await getDb();
        if (!db)
            return [];
        // Get top referrers by commission earned
        const result = await db.execute(`SELECT referrerCode, SUM(commissionEarned) as totalCommission, COUNT(*) as referralCount 
       FROM referrals GROUP BY referrerCode ORDER BY totalCommission DESC LIMIT 20`);
        return result[0] ?? [];
    }),
});
// ─── Leaderboard Router ────────────────────────────────────────────────────────
const leaderboardRouter = router({
    top: publicProcedure
        .input(z.object({ limit: z.number().min(1).max(100).default(50) }))
        .query(async ({ input }) => {
        return getLeaderboard(input.limit);
    }),
});
// ─── Lottery Router ────────────────────────────────────────────────────────────
const lotteryRouter = router({
    today: publicProcedure.query(async () => {
        const today = new Date().toISOString().split("T")[0];
        return getOrCreateLotteryDraw(today);
    }),
    myTickets: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return 0;
        const today = new Date().toISOString().split("T")[0];
        return getMyLotteryTickets(wallet.id, today);
    }),
    buyTickets: protectedProcedure
        .input(z.object({ count: z.number().min(1).max(100) }))
        .mutation(async ({ ctx, input }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const cost = input.count * LOTTERY_TICKET_PRICE;
        if (Number(wallet.polBalance) < cost) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient POL balance" });
        }
        // Deduct balance
        const db = await getDb();
        if (db) {
            const { sql } = await import("drizzle-orm");
            await db.update(wallets).set({ polBalance: sql `polBalance - ${cost}` }).where(eq(wallets.id, wallet.id));
        }
        const today = new Date().toISOString().split("T")[0];
        await getOrCreateLotteryDraw(today);
        await addLotteryTickets(wallet.id, today, input.count, "purchase");
        return { ticketsBought: input.count, costPaid: cost };
    }),
});
// ─── Mining Router ─────────────────────────────────────────────────────────────
const miningRouter = router({
    status: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const session = await getActiveMiningSession(wallet.id);
        if (!session)
            return { active: false, pendingPOL: 0, sessionId: null };
        const hoursElapsed = (Date.now() - session.lastCollectedAt.getTime()) / (1000 * 60 * 60);
        const pendingPOL = hoursElapsed * MINING_RATE_PER_HOUR;
        return { active: true, pendingPOL, sessionId: session.id, startedAt: session.startedAt };
    }),
    start: protectedProcedure.mutation(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const existing = await getActiveMiningSession(wallet.id);
        if (existing)
            return { session: existing, alreadyActive: true };
        const session = await startMiningSession(wallet.id);
        return { session, alreadyActive: false };
    }),
    collect: protectedProcedure.mutation(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const session = await getActiveMiningSession(wallet.id);
        if (!session)
            throw new TRPCError({ code: "NOT_FOUND", message: "No active mining session" });
        const hoursElapsed = (Date.now() - session.lastCollectedAt.getTime()) / (1000 * 60 * 60);
        const amount = hoursElapsed * MINING_RATE_PER_HOUR;
        if (amount < 0.001)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Not enough mined yet" });
        await collectMining(session.id, amount);
        await updateWalletBalance(wallet.id, amount);
        return { collected: amount };
    }),
    stop: protectedProcedure.mutation(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const session = await getActiveMiningSession(wallet.id);
        if (!session)
            throw new TRPCError({ code: "NOT_FOUND" });
        // Collect remaining before stopping
        const hoursElapsed = (Date.now() - session.lastCollectedAt.getTime()) / (1000 * 60 * 60);
        const amount = hoursElapsed * MINING_RATE_PER_HOUR;
        if (amount > 0.001) {
            await collectMining(session.id, amount);
            await updateWalletBalance(wallet.id, amount);
        }
        await stopMiningSession(session.id);
        return { collected: amount };
    }),
});
// ─── Shop Router ───────────────────────────────────────────────────────────────
const shopRouter = router({
    items: publicProcedure.query(async () => {
        await seedShopItems();
        return getShopItems();
    }),
    myPurchases: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return [];
        return getMyPurchases(wallet.id);
    }),
    buy: protectedProcedure
        .input(z.object({ itemId: z.number() }))
        .mutation(async ({ ctx, input }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const item = await getShopItem(input.itemId);
        if (!item || !item.active)
            throw new TRPCError({ code: "NOT_FOUND", message: "Item not found" });
        const price = Number(item.price);
        if (Number(wallet.polBalance) < price) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient POL balance" });
        }
        // Deduct balance
        const db = await getDb();
        if (db) {
            const { sql } = await import("drizzle-orm");
            await db.update(wallets).set({ polBalance: sql `polBalance - ${price}` }).where(eq(wallets.id, wallet.id));
            // Apply multiplier if applicable
            if (item.category === "multiplier" && item.multiplierValue) {
                await db.update(wallets).set({ rewardMultiplier: item.multiplierValue }).where(eq(wallets.id, wallet.id));
            }
        }
        const expiresAt = item.durationHours > 0 ? new Date(Date.now() + item.durationHours * 3600000) : undefined;
        await purchaseShopItem(wallet.id, item.id, price, expiresAt);
        return { success: true, item, expiresAt };
    }),
});
// ─── Premium Router ────────────────────────────────────────────────────────────
const premiumRouter = router({
    status: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return { isPremium: false, expiresAt: null };
        const premium = await getActivePremium(wallet.id);
        return { isPremium: !!premium, expiresAt: premium?.expiresAt ?? null };
    }),
    subscribe: protectedProcedure.mutation(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const existing = await getActivePremium(wallet.id);
        if (existing)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Already premium" });
        if (Number(wallet.polBalance) < PREMIUM_PRICE) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient POL balance" });
        }
        const db = await getDb();
        if (db) {
            const { sql } = await import("drizzle-orm");
            await db.update(wallets).set({ polBalance: sql `polBalance - ${PREMIUM_PRICE}` }).where(eq(wallets.id, wallet.id));
        }
        await createPremiumSubscription(wallet.id, PREMIUM_PRICE);
        return { success: true, expiresAt: new Date(Date.now() + 30 * 24 * 3600000) };
    }),
});
// ─── Tasks Router ──────────────────────────────────────────────────────────────
const tasksRouter = router({
    list: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        const allTasks = await getActiveTasks();
        await seedTasks();
        if (!wallet)
            return allTasks.map((t) => ({ ...t, completed: false }));
        const completedIds = await getCompletedTaskIds(wallet.id);
        return allTasks.map((t) => ({ ...t, completed: completedIds.includes(t.id) }));
    }),
    complete: protectedProcedure
        .input(z.object({ taskId: z.number() }))
        .mutation(async ({ ctx, input }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const completedIds = await getCompletedTaskIds(wallet.id);
        if (completedIds.includes(input.taskId)) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Task already completed" });
        }
        const allTasks = await getActiveTasks();
        const task = allTasks.find((t) => t.id === input.taskId);
        if (!task)
            throw new TRPCError({ code: "NOT_FOUND" });
        const reward = Number(task.reward);
        await completeTask(wallet.id, input.taskId, reward);
        await updateWalletBalance(wallet.id, reward);
        return { reward };
    }),
});
// ─── Withdrawal Router ─────────────────────────────────────────────────────────
const withdrawalRouter = router({
    request: protectedProcedure
        .input(z.object({ amount: z.number().min(1), toAddress: z.string().length(42) }))
        .mutation(async ({ ctx, input }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        if (Number(wallet.polBalance) < input.amount) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient balance" });
        }
        const db = await getDb();
        if (!db)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const { sql } = await import("drizzle-orm");
        await db.update(wallets).set({ polBalance: sql `polBalance - ${input.amount}` }).where(eq(wallets.id, wallet.id));
        await db.insert(withdrawalRequests).values({
            walletId: wallet.id,
            amount: String(input.amount),
            toAddress: input.toAddress,
        });
        return { success: true };
    }),
    myRequests: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return [];
        const db = await getDb();
        if (!db)
            return [];
        return db.select().from(withdrawalRequests).where(eq(withdrawalRequests.walletId, wallet.id)).orderBy(desc(withdrawalRequests.createdAt)).limit(20);
    }),
});
// ─── Admin Router ──────────────────────────────────────────────────────────────
const adminRouter = router({
    stats: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        return getAdminStats();
    }),
    pendingWithdrawals: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        return getPendingWithdrawals();
    }),
    allWithdrawals: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        return getAllWithdrawals();
    }),
    updateWithdrawal: protectedProcedure
        .input(z.object({
        id: z.number(),
        status: z.enum(["approved", "rejected", "completed"]),
        txHash: z.string().optional(),
        adminNote: z.string().optional(),
    }))
        .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        await updateWithdrawalStatus(input.id, input.status, input.txHash, input.adminNote);
        // Notify user via Notik
        const db2 = await getDb();
        if (db2) {
            const [wr] = await db2.select().from(withdrawalRequests).where(eq(withdrawalRequests.id, input.id)).limit(1);
            if (wr) {
                if (input.status === "approved" || input.status === "completed") {
                    sendNotikNotification({
                        ...NotikTemplates.withdrawalApproved(Number(wr.amount)),
                    }).catch(() => { });
                }
                else if (input.status === "rejected") {
                    sendNotikNotification({
                        ...NotikTemplates.withdrawalRejected(input.adminNote),
                    }).catch(() => { });
                }
            }
        }
        return { success: true };
    }),
    getSetting: protectedProcedure
        .input(z.object({ key: z.string() }))
        .query(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        return getAdminSetting(input.key);
    }),
    setSetting: protectedProcedure
        .input(z.object({ key: z.string(), value: z.string() }))
        .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        await setAdminSetting(input.key, input.value);
        return { success: true };
    }),
    allUsers: protectedProcedure.query(async ({ ctx }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        return getLeaderboard(200);
    }),
    addShopItem: protectedProcedure
        .input(z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        price: z.number().positive(),
        category: z.enum(["badge", "cosmetic", "multiplier", "boost"]),
        multiplierValue: z.number().default(1),
        durationHours: z.number().default(0),
        icon: z.string().optional(),
        rarity: z.enum(["common", "rare", "epic", "legendary"]).default("common"),
    }))
        .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        const db = await getDb();
        if (!db)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        await db.insert(shopItems).values({
            name: input.name,
            description: input.description,
            price: String(input.price),
            category: input.category,
            multiplierValue: String(input.multiplierValue),
            durationHours: input.durationHours,
            icon: input.icon,
            rarity: input.rarity,
        });
        return { success: true };
    }),
    addTask: protectedProcedure
        .input(z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        reward: z.number().positive(),
        taskType: z.enum(["twitter_follow", "twitter_like", "twitter_retweet", "telegram", "discord", "custom"]),
        targetUrl: z.string().optional(),
    }))
        .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        const db = await getDb();
        if (!db)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        await db.insert(tasks).values({
            title: input.title,
            description: input.description,
            reward: String(input.reward),
            taskType: input.taskType,
            targetUrl: input.targetUrl,
        });
        return { success: true };
    }),
    updateFaucetSettings: protectedProcedure
        .input(z.object({
        claimAmount: z.number().positive().optional(),
        cooldownHours: z.number().positive().optional(),
    }))
        .mutation(async ({ ctx, input }) => {
        if (ctx.user.role !== "admin")
            throw new TRPCError({ code: "FORBIDDEN" });
        if (input.claimAmount !== undefined)
            await setAdminSetting("claimAmount", String(input.claimAmount));
        if (input.cooldownHours !== undefined)
            await setAdminSetting("cooldownHours", String(input.cooldownHours));
        return { success: true };
    }),
});
// ─── Email Auth Router ──────────────────────────────────────────────────────────────────────────────
const emailAuthRouter = router({
    register: publicProcedure
        .input(z.object({
        email: z.string().email(),
        password: z.string().min(8),
        name: z.string().min(2).optional(),
        referredBy: z.string().optional(),
    }))
        .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const { users } = await import("../drizzle/schema");
        // Check if email already exists
        const existing = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
        if (existing.length > 0) {
            throw new TRPCError({ code: "CONFLICT", message: "Email déjà utilisé" });
        }
        const passwordHash = await bcrypt.hash(input.password, 12);
        const openId = `email_${input.email.toLowerCase()}`;
        await upsertUser({
            openId,
            email: input.email,
            name: input.name || input.email.split("@")[0],
            loginMethod: "email",
            passwordHash,
            emailVerified: false,
        });
        const user = await getUserByOpenId(openId);
        if (!user)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        // Create wallet with a generated address placeholder
        const pseudoAddress = `0x${Buffer.from(openId).toString("hex").padEnd(40, "0").slice(0, 40)}`;
        const wallet = await getOrCreateWallet(user.id, pseudoAddress, input.referredBy);
        // Set session cookie
        const { SignJWT } = await import("jose");
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "polyfaucet-secret");
        const token = await new SignJWT({ openId, appId: process.env.VITE_APP_ID || "polfaucet-app", name: "User", walletAddress: pseudoAddress })
            .setProtectedHeader({ alg: "HS256" })
            .setExpirationTime("30d")
            .sign(secret);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
        return { success: true, user, wallet };
    }),
    loginEmail: publicProcedure
        .input(z.object({
        email: z.string().email(),
        password: z.string().min(1),
    }))
        .mutation(async ({ input, ctx }) => {
        const db = await getDb();
        if (!db)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const { users } = await import("../drizzle/schema");
        const openId = `email_${input.email.toLowerCase()}`;
        const userRows = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
        const user = userRows[0];
        if (!user || !user.passwordHash) {
            throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou mot de passe incorrect" });
        }
        const valid = await bcrypt.compare(input.password, user.passwordHash);
        if (!valid) {
            throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou mot de passe incorrect" });
        }
        const pseudoAddress = `0x${Buffer.from(openId).toString("hex").padEnd(40, "0").slice(0, 40)}`;
        const wallet = await getOrCreateWallet(user.id, pseudoAddress);
        const premium = wallet ? await getActivePremium(wallet.id) : null;
        // Set session cookie
        const { SignJWT } = await import("jose");
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "polyfaucet-secret");
        const token = await new SignJWT({ openId, appId: process.env.VITE_APP_ID || "polfaucet-app", name: "User", walletAddress: pseudoAddress })
            .setProtectedHeader({ alg: "HS256" })
            .setExpirationTime("30d")
            .sign(secret);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 30 * 24 * 60 * 60 * 1000 });
        return { success: true, user, wallet, isPremium: !!premium };
    }),
});
// ─── Autosurf Router ──────────────────────────────────────────────────────────────────────────────
const AUTOSURF_DAILY_LIMIT = 100;
const AUTOSURF_REWARD_PER_PAGE = 0.0002; // POL
const AUTOSURF_POP_COOLDOWN_MS = 90000; // 90 seconds
const autosurfRouter = router({
    status: protectedProcedure.query(async ({ ctx }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            return { pagesViewed: 0, dailyLimit: AUTOSURF_DAILY_LIMIT, canSurf: false };
        const db = await getDb();
        if (!db)
            return { pagesViewed: 0, dailyLimit: AUTOSURF_DAILY_LIMIT, canSurf: true };
        const today = new Date().toISOString().slice(0, 10);
        const sessions = await db.select().from(autosurfSessions)
            .where(and(eq(autosurfSessions.walletId, wallet.id), eq(autosurfSessions.sessionDate, today)))
            .limit(1);
        const session = sessions[0];
        return {
            pagesViewed: session?.pagesViewed || 0,
            dailyLimit: AUTOSURF_DAILY_LIMIT,
            canSurf: (session?.pagesViewed || 0) < AUTOSURF_DAILY_LIMIT,
            totalEarned: session?.totalEarned || "0",
            lastPopAt: session?.lastPopAt || null,
        };
    }),
    creditPage: protectedProcedure
        .input(z.object({
        triggerPop: z.boolean().default(false),
    }))
        .mutation(async ({ ctx, input }) => {
        const wallet = await getWalletByUserId(ctx.user.id);
        if (!wallet)
            throw new TRPCError({ code: "NOT_FOUND" });
        const db = await getDb();
        if (!db)
            throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        const today = new Date().toISOString().slice(0, 10);
        const sessions = await db.select().from(autosurfSessions)
            .where(and(eq(autosurfSessions.walletId, wallet.id), eq(autosurfSessions.sessionDate, today)))
            .limit(1);
        const session = sessions[0];
        if (session && session.pagesViewed >= AUTOSURF_DAILY_LIMIT) {
            throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Limite journalière atteinte" });
        }
        const premium = await getActivePremium(wallet.id);
        const multiplier = premium ? 2 : Number(wallet.rewardMultiplier);
        const reward = AUTOSURF_REWARD_PER_PAGE * multiplier;
        const now = Date.now();
        const newLastPopAt = input.triggerPop ? now : (session?.lastPopAt || null);
        if (!session) {
            await db.insert(autosurfSessions).values({
                walletId: wallet.id,
                sessionDate: today,
                pagesViewed: 1,
                totalEarned: String(reward),
                lastPopAt: newLastPopAt,
            });
        }
        else {
            const { sql } = await import("drizzle-orm");
            await db.update(autosurfSessions).set({
                pagesViewed: session.pagesViewed + 1,
                totalEarned: sql `totalEarned + ${reward}`,
                lastPopAt: newLastPopAt || session.lastPopAt,
            }).where(eq(autosurfSessions.id, session.id));
        }
        await updateWalletBalance(wallet.id, reward);
        return { reward, pagesViewed: (session?.pagesViewed || 0) + 1 };
    }),
});
// ─── App Router ──────────────────────────────────────────────────────────────────────────────
export const appRouter = router({
    system: systemRouter,
    auth: router({
        me: publicProcedure.query((opts) => opts.ctx.user),
        logout: publicProcedure.mutation(({ ctx }) => {
            const cookieOptions = getSessionCookieOptions(ctx.req);
            ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
            return { success: true };
        }),
    }),
    wallet: walletRouter,
    faucet: faucetRouter,
    referral: referralRouter,
    leaderboard: leaderboardRouter,
    lottery: lotteryRouter,
    mining: miningRouter,
    shop: shopRouter,
    premium: premiumRouter,
    tasks: tasksRouter,
    withdrawal: withdrawalRouter,
    admin: adminRouter,
    emailAuth: emailAuthRouter,
    autosurf: autosurfRouter,
});
//# sourceMappingURL=routers.js.map