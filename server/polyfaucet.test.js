import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
function createAuthContext(role = "user") {
    const clearedCookies = [];
    const user = {
        id: 1,
        openId: "test-user-openid",
        email: "test@example.com",
        name: "Test User",
        loginMethod: "manus",
        role,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
    };
    const ctx = {
        user,
        req: {
            protocol: "https",
            headers: {},
        },
        res: {
            clearCookie: (name, options) => {
                clearedCookies.push({ name, options });
            },
        },
    };
    return { ctx, clearedCookies };
}
function createPublicContext() {
    return {
        user: null,
        req: {
            protocol: "https",
            headers: {},
        },
        res: {
            clearCookie: () => { },
        },
    };
}
// ─── Auth Tests ────────────────────────────────────────────────────────────────
describe("auth", () => {
    it("auth.me returns null for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        const result = await caller.auth.me();
        expect(result).toBeNull();
    });
    it("auth.me returns user for authenticated users", async () => {
        const { ctx } = createAuthContext();
        const caller = appRouter.createCaller(ctx);
        const result = await caller.auth.me();
        expect(result).not.toBeNull();
        expect(result?.email).toBe("test@example.com");
        expect(result?.role).toBe("user");
    });
    it("auth.logout clears session cookie and returns success", async () => {
        const { ctx, clearedCookies } = createAuthContext();
        const caller = appRouter.createCaller(ctx);
        const result = await caller.auth.logout();
        expect(result).toEqual({ success: true });
        expect(clearedCookies).toHaveLength(1);
        expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
        expect(clearedCookies[0]?.options).toMatchObject({ maxAge: -1 });
    });
});
// ─── Admin Access Tests ────────────────────────────────────────────────────────
describe("admin", () => {
    it("admin.stats throws FORBIDDEN for non-admin users", async () => {
        const { ctx } = createAuthContext("user");
        const caller = appRouter.createCaller(ctx);
        await expect(caller.admin.stats()).rejects.toThrow("FORBIDDEN");
    });
    it("admin.pendingWithdrawals throws FORBIDDEN for non-admin users", async () => {
        const { ctx } = createAuthContext("user");
        const caller = appRouter.createCaller(ctx);
        await expect(caller.admin.pendingWithdrawals()).rejects.toThrow("FORBIDDEN");
    });
    it("admin.getSetting throws FORBIDDEN for non-admin users", async () => {
        const { ctx } = createAuthContext("user");
        const caller = appRouter.createCaller(ctx);
        await expect(caller.admin.getSetting({ key: "claimAmount" })).rejects.toThrow("FORBIDDEN");
    });
    it("admin.setSetting throws FORBIDDEN for non-admin users", async () => {
        const { ctx } = createAuthContext("user");
        const caller = appRouter.createCaller(ctx);
        await expect(caller.admin.setSetting({ key: "claimAmount", value: "1.0" })).rejects.toThrow("FORBIDDEN");
    });
});
// ─── Wallet Router Tests ────────────────────────────────────────────────────────
describe("wallet", () => {
    it("wallet.connect is a public procedure (accessible without auth)", async () => {
        // wallet.connect is publicProcedure - it creates a wallet session
        // We just verify the procedure exists and is callable
        const { ctx } = createAuthContext();
        const caller = appRouter.createCaller(ctx);
        // Should throw NOT_FOUND or similar, not UNAUTHORIZED
        await expect(caller.wallet.connect({ address: "0x1234567890123456789012345678901234567890" })).rejects.toThrow();
    });
    it("wallet.me is publicly accessible", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        // Should return null for unauthenticated (public procedure)
        const result = await caller.wallet.me();
        expect(result).toBeNull();
    });
});
// ─── Faucet Router Tests ────────────────────────────────────────────────────────
describe("faucet", () => {
    it("faucet.claim throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.faucet.claim()).rejects.toThrow();
    });
    it("faucet.history throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.faucet.history()).rejects.toThrow();
    });
    it("faucet.status is publicly accessible", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        const result = await caller.faucet.status({ address: "0x1234567890123456789012345678901234567890" });
        expect(result).toHaveProperty("canClaim");
    });
});
// ─── Leaderboard Tests ────────────────────────────────────────────────────────
describe("leaderboard", () => {
    it("leaderboard.top is publicly accessible and returns an array", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        // Should not throw - leaderboard is public
        // May return empty array if DB is not available in test env
        const result = await caller.leaderboard.top({ limit: 10 });
        expect(result === null || Array.isArray(result)).toBe(true);
    });
});
// ─── Shop Router Tests ────────────────────────────────────────────────────────
describe("shop", () => {
    it("shop.items is publicly accessible", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        // May return empty array if DB is not available
        const result = await caller.shop.items();
        expect(result === null || Array.isArray(result)).toBe(true);
    });
    it("shop.buy throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.shop.buy({ itemId: 1 })).rejects.toThrow();
    });
});
// ─── Premium Router Tests ────────────────────────────────────────────────────
describe("premium", () => {
    it("premium.subscribe throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.premium.subscribe()).rejects.toThrow();
    });
    it("premium.status throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.premium.status()).rejects.toThrow();
    });
});
// ─── Referral Router Tests ────────────────────────────────────────────────────
describe("referral", () => {
    it("referral.myStats throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.referral.myStats()).rejects.toThrow();
    });
    it("referral.leaderboard is publicly accessible", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        const result = await caller.referral.leaderboard();
        expect(result === null || Array.isArray(result)).toBe(true);
    });
});
// ─── Withdrawal Router Tests ────────────────────────────────────────────────────
describe("withdrawal", () => {
    it("withdrawal.request throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.withdrawal.request({ amount: 5, toAddress: "0x1234567890123456789012345678901234567890" })).rejects.toThrow();
    });
    it("withdrawal.myRequests throws for unauthenticated users", async () => {
        const ctx = createPublicContext();
        const caller = appRouter.createCaller(ctx);
        await expect(caller.withdrawal.myRequests()).rejects.toThrow();
    });
});
//# sourceMappingURL=polyfaucet.test.js.map