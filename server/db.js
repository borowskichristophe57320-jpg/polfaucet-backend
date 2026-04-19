import { and, desc, eq, gte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { adminSettings, claims, lotteryDraws, lotteryTickets, miningSessions, premiumSubscriptions, referralCommissions, referrals, shopItems, shopPurchases, taskCompletions, tasks, users, wallets, withdrawalRequests, } from "../drizzle/schema";
import { ENV } from "./_core/env";
let _db = null;
export async function getDb() {
    if (!_db && process.env.DATABASE_URL) {
        try {
            _db = drizzle(process.env.DATABASE_URL);
        }
        catch (error) {
            console.warn("[Database] Failed to connect:", error);
            _db = null;
        }
    }
    return _db;
}
// ─── Users ─────────────────────────────────────────────────────────────────────
export async function upsertUser(user) {
    if (!user.openId)
        throw new Error("User openId is required for upsert");
    const db = await getDb();
    if (!db)
        return;
    const values = { openId: user.openId };
    const updateSet = {};
    const textFields = ["name", "email", "loginMethod", "passwordHash"];
    textFields.forEach((field) => {
        const value = user[field];
        if (value === undefined)
            return;
        const normalized = value ?? null;
        values[field] = normalized;
        updateSet[field] = normalized;
    });
    if (user.emailVerified !== undefined) {
        values.emailVerified = user.emailVerified;
        updateSet.emailVerified = user.emailVerified;
    }
    if (user.lastSignedIn !== undefined) {
        values.lastSignedIn = user.lastSignedIn;
        updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
        values.role = user.role;
        updateSet.role = user.role;
    }
    else if (user.openId === ENV.ownerOpenId) {
        values.role = "admin";
        updateSet.role = "admin";
    }
    if (!values.lastSignedIn)
        values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0)
        updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}
export async function getUserByOpenId(openId) {
    const db = await getDb();
    if (!db)
        return undefined;
    const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return result[0];
}
// ─── Wallets ───────────────────────────────────────────────────────────────────
export async function getWalletByAddress(address) {
    const db = await getDb();
    if (!db)
        return undefined;
    const result = await db.select().from(wallets).where(eq(wallets.address, address.toLowerCase())).limit(1);
    return result[0];
}
export async function getWalletByUserId(userId) {
    const db = await getDb();
    if (!db)
        return undefined;
    const result = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
    return result[0];
}
export async function createWallet(data) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    await db.insert(wallets).values({
        userId: data.userId,
        address: data.address.toLowerCase(),
        referralCode: data.referralCode,
        referredBy: data.referredBy,
    });
    return getWalletByAddress(data.address);
}
export async function updateWalletBalance(walletId, delta, addToEarned = true) {
    const db = await getDb();
    if (!db)
        return;
    await db
        .update(wallets)
        .set({
        polBalance: sql `polBalance + ${delta}`,
        totalEarned: addToEarned ? sql `totalEarned + ${delta}` : undefined,
    })
        .where(eq(wallets.id, walletId));
}
export async function updateWalletLastClaim(walletId, streak) {
    const db = await getDb();
    if (!db)
        return;
    await db
        .update(wallets)
        .set({ lastClaimAt: new Date(), claimStreak: streak })
        .where(eq(wallets.id, walletId));
}
// ─── Claims ────────────────────────────────────────────────────────────────────
export async function createClaim(data) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    await db.insert(claims).values({
        walletId: data.walletId,
        amount: String(data.amount),
        bonusAmount: String(data.bonusAmount ?? 0),
        bonusType: data.bonusType,
    });
    const result = await db
        .select()
        .from(claims)
        .where(eq(claims.walletId, data.walletId))
        .orderBy(desc(claims.createdAt))
        .limit(1);
    return result[0];
}
export async function getClaimHistory(walletId, limit = 20) {
    const db = await getDb();
    if (!db)
        return [];
    return db
        .select()
        .from(claims)
        .where(eq(claims.walletId, walletId))
        .orderBy(desc(claims.createdAt))
        .limit(limit);
}
// ─── Referrals ─────────────────────────────────────────────────────────────────
export async function createReferral(referrerCode, referredAddress) {
    const db = await getDb();
    if (!db)
        return;
    await db.insert(referrals).values({ referrerCode, referredAddress: referredAddress.toLowerCase() });
}
export async function getReferralsByCode(referrerCode) {
    const db = await getDb();
    if (!db)
        return [];
    return db.select().from(referrals).where(eq(referrals.referrerCode, referrerCode));
}
export async function addReferralCommission(data) {
    const db = await getDb();
    if (!db)
        return;
    await db.insert(referralCommissions).values({
        referrerCode: data.referrerCode,
        referredAddress: data.referredAddress.toLowerCase(),
        claimId: data.claimId,
        amount: String(data.amount),
        level: data.level,
    });
    // Add to referral total
    await db
        .update(referrals)
        .set({ commissionEarned: sql `commissionEarned + ${data.amount}` })
        .where(and(eq(referrals.referrerCode, data.referrerCode), eq(referrals.referredAddress, data.referredAddress.toLowerCase())));
}
// ─── Leaderboard ───────────────────────────────────────────────────────────────
export async function getLeaderboard(limit = 50) {
    const db = await getDb();
    if (!db)
        return [];
    return db
        .select({
        address: wallets.address,
        totalEarned: wallets.totalEarned,
        claimStreak: wallets.claimStreak,
        referralCode: wallets.referralCode,
    })
        .from(wallets)
        .orderBy(desc(wallets.totalEarned))
        .limit(limit);
}
// ─── Lottery ───────────────────────────────────────────────────────────────────
export async function getOrCreateLotteryDraw(drawDate) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    const existing = await db.select().from(lotteryDraws).where(eq(lotteryDraws.drawDate, drawDate)).limit(1);
    if (existing[0])
        return existing[0];
    await db.insert(lotteryDraws).values({ drawDate, prizeAmount: "0", totalTickets: 0 });
    const created = await db.select().from(lotteryDraws).where(eq(lotteryDraws.drawDate, drawDate)).limit(1);
    return created[0];
}
export async function addLotteryTickets(walletId, drawDate, count, source) {
    const db = await getDb();
    if (!db)
        return;
    await db.insert(lotteryTickets).values({ walletId, drawDate, ticketCount: count, source });
    await db.update(lotteryDraws).set({ totalTickets: sql `totalTickets + ${count}` }).where(eq(lotteryDraws.drawDate, drawDate));
}
export async function getMyLotteryTickets(walletId, drawDate) {
    const db = await getDb();
    if (!db)
        return 0;
    const result = await db
        .select({ total: sql `SUM(ticketCount)` })
        .from(lotteryTickets)
        .where(and(eq(lotteryTickets.walletId, walletId), eq(lotteryTickets.drawDate, drawDate)));
    return Number(result[0]?.total ?? 0);
}
// ─── Mining ────────────────────────────────────────────────────────────────────
export async function getActiveMiningSession(walletId) {
    const db = await getDb();
    if (!db)
        return undefined;
    const result = await db
        .select()
        .from(miningSessions)
        .where(and(eq(miningSessions.walletId, walletId), eq(miningSessions.active, true)))
        .limit(1);
    return result[0];
}
export async function startMiningSession(walletId) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    await db.insert(miningSessions).values({ walletId });
    return getActiveMiningSession(walletId);
}
export async function collectMining(sessionId, amount) {
    const db = await getDb();
    if (!db)
        return;
    await db
        .update(miningSessions)
        .set({ lastCollectedAt: new Date(), totalCollected: sql `totalCollected + ${amount}` })
        .where(eq(miningSessions.id, sessionId));
}
export async function stopMiningSession(sessionId) {
    const db = await getDb();
    if (!db)
        return;
    await db.update(miningSessions).set({ active: false }).where(eq(miningSessions.id, sessionId));
}
// ─── Shop ──────────────────────────────────────────────────────────────────────
export async function getShopItems() {
    const db = await getDb();
    if (!db)
        return [];
    return db.select().from(shopItems).where(eq(shopItems.active, true));
}
export async function getShopItem(id) {
    const db = await getDb();
    if (!db)
        return undefined;
    const result = await db.select().from(shopItems).where(eq(shopItems.id, id)).limit(1);
    return result[0];
}
export async function purchaseShopItem(walletId, itemId, price, expiresAt) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    await db.insert(shopPurchases).values({
        walletId,
        itemId,
        pricePaid: String(price),
        expiresAt,
    });
}
export async function getMyPurchases(walletId) {
    const db = await getDb();
    if (!db)
        return [];
    return db
        .select({ purchase: shopPurchases, item: shopItems })
        .from(shopPurchases)
        .innerJoin(shopItems, eq(shopPurchases.itemId, shopItems.id))
        .where(eq(shopPurchases.walletId, walletId))
        .orderBy(desc(shopPurchases.createdAt));
}
// ─── Premium ───────────────────────────────────────────────────────────────────
export async function getActivePremium(walletId) {
    const db = await getDb();
    if (!db)
        return undefined;
    const now = new Date();
    const result = await db
        .select()
        .from(premiumSubscriptions)
        .where(and(eq(premiumSubscriptions.walletId, walletId), eq(premiumSubscriptions.active, true), gte(premiumSubscriptions.expiresAt, now)))
        .limit(1);
    return result[0];
}
export async function createPremiumSubscription(walletId, price) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1);
    await db.insert(premiumSubscriptions).values({
        walletId,
        expiresAt,
        pricePaid: String(price),
    });
}
// ─── Tasks ─────────────────────────────────────────────────────────────────────
export async function getActiveTasks() {
    const db = await getDb();
    if (!db)
        return [];
    return db.select().from(tasks).where(eq(tasks.active, true));
}
export async function getCompletedTaskIds(walletId) {
    const db = await getDb();
    if (!db)
        return [];
    const result = await db
        .select({ taskId: taskCompletions.taskId })
        .from(taskCompletions)
        .where(eq(taskCompletions.walletId, walletId));
    return result.map((r) => r.taskId);
}
export async function completeTask(walletId, taskId, reward) {
    const db = await getDb();
    if (!db)
        throw new Error("DB not available");
    await db.insert(taskCompletions).values({ walletId, taskId, reward: String(reward) });
}
// ─── Admin ─────────────────────────────────────────────────────────────────────
export async function getAdminSetting(key) {
    const db = await getDb();
    if (!db)
        return null;
    const result = await db.select().from(adminSettings).where(eq(adminSettings.key, key)).limit(1);
    return result[0]?.value ?? null;
}
export async function setAdminSetting(key, value) {
    const db = await getDb();
    if (!db)
        return;
    await db.insert(adminSettings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}
export async function getPendingWithdrawals() {
    const db = await getDb();
    if (!db)
        return [];
    return db
        .select()
        .from(withdrawalRequests)
        .where(eq(withdrawalRequests.status, "pending"))
        .orderBy(desc(withdrawalRequests.createdAt));
}
export async function getAllWithdrawals(limit = 100) {
    const db = await getDb();
    if (!db)
        return [];
    return db
        .select()
        .from(withdrawalRequests)
        .orderBy(desc(withdrawalRequests.createdAt))
        .limit(limit);
}
export async function updateWithdrawalStatus(id, status, txHash, adminNote) {
    const db = await getDb();
    if (!db)
        return;
    await db
        .update(withdrawalRequests)
        .set({ status, txHash, adminNote })
        .where(eq(withdrawalRequests.id, id));
}
export async function getAdminStats() {
    const db = await getDb();
    if (!db)
        return null;
    const [totalUsers] = await db.select({ count: sql `COUNT(*)` }).from(users);
    const [totalWallets] = await db.select({ count: sql `COUNT(*)` }).from(wallets);
    const [totalClaims] = await db.select({ count: sql `COUNT(*)` }).from(claims);
    const [totalEarned] = await db.select({ sum: sql `SUM(totalEarned)` }).from(wallets);
    const [pendingWithdrawals] = await db
        .select({ count: sql `COUNT(*)` })
        .from(withdrawalRequests)
        .where(eq(withdrawalRequests.status, "pending"));
    return {
        totalUsers: Number(totalUsers?.count ?? 0),
        totalWallets: Number(totalWallets?.count ?? 0),
        totalClaims: Number(totalClaims?.count ?? 0),
        totalEarned: totalEarned?.sum ?? "0",
        pendingWithdrawals: Number(pendingWithdrawals?.count ?? 0),
    };
}
export async function seedShopItems() {
    const db = await getDb();
    if (!db)
        return;
    const existing = await db.select().from(shopItems).limit(1);
    if (existing.length > 0)
        return;
    await db.insert(shopItems).values([
        { name: "Bronze Badge", description: "Show off your early supporter status", category: "badge", price: "0.5", icon: "🥉", rarity: "common" },
        { name: "Silver Badge", description: "A shiny silver badge for dedicated users", category: "badge", price: "2", icon: "🥈", rarity: "rare" },
        { name: "Gold Badge", description: "Exclusive gold badge for top earners", category: "badge", price: "5", icon: "🥇", rarity: "epic" },
        { name: "Diamond Crown", description: "The ultimate status symbol", category: "cosmetic", price: "20", icon: "💎", rarity: "legendary" },
        { name: "1.5x Multiplier (7 days)", description: "Boost your rewards by 1.5x for 7 days", category: "multiplier", price: "3", multiplierValue: "1.50", durationHours: 168, icon: "⚡", rarity: "rare" },
        { name: "2x Multiplier (3 days)", description: "Double your rewards for 3 days", category: "multiplier", price: "5", multiplierValue: "2.00", durationHours: 72, icon: "🚀", rarity: "epic" },
        { name: "Polygon Pioneer", description: "Exclusive cosmetic for Polygon enthusiasts", category: "cosmetic", price: "10", icon: "🔷", rarity: "epic" },
        { name: "Lucky Charm", description: "Increases lottery ticket rewards by 2x", category: "boost", price: "8", icon: "🍀", rarity: "rare" },
    ]);
}
export async function seedTasks() {
    const db = await getDb();
    if (!db)
        return;
    const existing = await db.select().from(tasks).limit(1);
    if (existing.length > 0)
        return;
    await db.insert(tasks).values([
        { title: "Follow @PolFaucet on Twitter", description: "Follow our official Twitter account", reward: "0.1", taskType: "twitter_follow", targetUrl: "https://twitter.com/PolFaucet" },
        { title: "Retweet our pinned post", description: "Retweet our latest announcement", reward: "0.05", taskType: "twitter_retweet", targetUrl: "https://twitter.com/PolFaucet" },
        { title: "Join our Telegram", description: "Join the PolFaucet Telegram community", reward: "0.1", taskType: "telegram", targetUrl: "https://t.me/PolFaucet" },
        { title: "Join our Discord", description: "Join the PolFaucet Discord server", reward: "0.1", taskType: "discord", targetUrl: "https://discord.gg/PolFaucet" },
        { title: "Like our Twitter post", description: "Like our latest Twitter post", reward: "0.03", taskType: "twitter_like", targetUrl: "https://twitter.com/PolFaucet" },
    ]);
}
//# sourceMappingURL=db.js.map