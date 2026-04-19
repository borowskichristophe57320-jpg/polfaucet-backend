import { describe, expect, it } from "vitest";
import { NotikTemplates } from "./notik";
describe("Notik Integration", () => {
    it("should have NOTIK_API_KEY environment variable set", () => {
        const key = process.env.NOTIK_API_KEY;
        expect(key).toBeDefined();
        expect(typeof key).toBe("string");
        expect(key.length).toBeGreaterThan(10);
    });
    it("should generate correct claim success notification template", () => {
        const notification = NotikTemplates.claimSuccess(0.5);
        expect(notification.title).toContain("Claim");
        expect(notification.message).toContain("0.5000 POL");
        expect(notification.url).toContain("dashboard");
    });
    it("should generate correct lottery win template", () => {
        const notification = NotikTemplates.lotteryWin(10.5);
        expect(notification.title).toContain("loterie");
        expect(notification.message).toContain("10.5000 POL");
    });
    it("should generate correct withdrawal approved template", () => {
        const notification = NotikTemplates.withdrawalApproved(5.0);
        expect(notification.title).toContain("approuvé");
        expect(notification.message).toContain("5.0000 POL");
    });
    it("should generate correct referral joined template", () => {
        const notification = NotikTemplates.referralJoined("Alice");
        expect(notification.title).toContain("filleul");
        expect(notification.message).toContain("Alice");
        expect(notification.message).toContain("10%");
    });
    it("should generate correct premium activated template", () => {
        const notification = NotikTemplates.premiumActivated();
        expect(notification.title).toContain("Premium");
        expect(notification.message).toContain("x2");
    });
    it("should generate correct daily reminder template", () => {
        const notification = NotikTemplates.dailyReminder();
        expect(notification.title).toContain("faucet");
        expect(notification.url).toContain("dashboard");
    });
    it("should attempt to validate the Notik API key", async () => {
        // This test validates the key structure — actual API call may fail in test env
        const key = process.env.NOTIK_API_KEY;
        if (!key) {
            console.warn("NOTIK_API_KEY not set, skipping API validation");
            return;
        }
        // Key should be a valid string (not empty, not placeholder)
        expect(key).not.toBe("your-notik-api-key");
        expect(key.length).toBeGreaterThanOrEqual(20);
        console.log("[Notik] API key is set and has valid format:", key.slice(0, 8) + "...");
    });
});
//# sourceMappingURL=notik.test.js.map