import { InsertUser } from "../drizzle/schema";
export declare function getDb(): Promise<import("drizzle-orm/mysql2").MySql2Database<Record<string, unknown>> & {
    $client: import("mysql2").Pool;
}>;
export declare function upsertUser(user: InsertUser): Promise<void>;
export declare function getUserByOpenId(openId: string): Promise<{
    id: number;
    openId: string;
    name: string;
    email: string;
    loginMethod: string;
    role: "user" | "admin";
    createdAt: Date;
    updatedAt: Date;
    lastSignedIn: Date;
    passwordHash: string;
    emailVerified: boolean;
}>;
export declare function getWalletByAddress(address: string): Promise<{
    id: number;
    userId: number;
    address: string;
    polBalance: string;
    totalEarned: string;
    totalWithdrawn: string;
    claimStreak: number;
    lastClaimAt: Date;
    referralCode: string;
    referredBy: string;
    rewardMultiplier: string;
    equippedItems: string;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function getWalletByUserId(userId: number): Promise<{
    id: number;
    userId: number;
    address: string;
    polBalance: string;
    totalEarned: string;
    totalWithdrawn: string;
    claimStreak: number;
    lastClaimAt: Date;
    referralCode: string;
    referredBy: string;
    rewardMultiplier: string;
    equippedItems: string;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function createWallet(data: {
    userId: number;
    address: string;
    referralCode: string;
    referredBy?: string;
}): Promise<{
    id: number;
    userId: number;
    address: string;
    polBalance: string;
    totalEarned: string;
    totalWithdrawn: string;
    claimStreak: number;
    lastClaimAt: Date;
    referralCode: string;
    referredBy: string;
    rewardMultiplier: string;
    equippedItems: string;
    createdAt: Date;
    updatedAt: Date;
}>;
export declare function updateWalletBalance(walletId: number, delta: number, addToEarned?: boolean): Promise<void>;
export declare function updateWalletLastClaim(walletId: number, streak: number): Promise<void>;
export declare function createClaim(data: {
    walletId: number;
    amount: number;
    bonusAmount?: number;
    bonusType?: string;
}): Promise<{
    id: number;
    walletId: number;
    amount: string;
    bonusAmount: string;
    bonusType: string;
    txHash: string;
    createdAt: Date;
}>;
export declare function getClaimHistory(walletId: number, limit?: number): Promise<{
    id: number;
    walletId: number;
    amount: string;
    bonusAmount: string;
    bonusType: string;
    txHash: string;
    createdAt: Date;
}[]>;
export declare function createReferral(referrerCode: string, referredAddress: string): Promise<void>;
export declare function getReferralsByCode(referrerCode: string): Promise<{
    id: number;
    referrerCode: string;
    referredAddress: string;
    commissionEarned: string;
    createdAt: Date;
}[]>;
export declare function addReferralCommission(data: {
    referrerCode: string;
    referredAddress: string;
    claimId: number;
    amount: number;
    level: number;
}): Promise<void>;
export declare function getLeaderboard(limit?: number): Promise<{
    address: string;
    totalEarned: string;
    claimStreak: number;
    referralCode: string;
}[]>;
export declare function getOrCreateLotteryDraw(drawDate: string): Promise<{
    id: number;
    drawDate: string;
    winnerWalletId: number;
    prizeAmount: string;
    totalTickets: number;
    drawn: boolean;
    createdAt: Date;
}>;
export declare function addLotteryTickets(walletId: number, drawDate: string, count: number, source: "claim" | "purchase"): Promise<void>;
export declare function getMyLotteryTickets(walletId: number, drawDate: string): Promise<number>;
export declare function getActiveMiningSession(walletId: number): Promise<{
    id: number;
    walletId: number;
    startedAt: Date;
    lastCollectedAt: Date;
    totalCollected: string;
    active: boolean;
}>;
export declare function startMiningSession(walletId: number): Promise<{
    id: number;
    walletId: number;
    startedAt: Date;
    lastCollectedAt: Date;
    totalCollected: string;
    active: boolean;
}>;
export declare function collectMining(sessionId: number, amount: number): Promise<void>;
export declare function stopMiningSession(sessionId: number): Promise<void>;
export declare function getShopItems(): Promise<{
    id: number;
    name: string;
    description: string;
    category: "badge" | "cosmetic" | "multiplier" | "boost";
    price: string;
    multiplierValue: string;
    durationHours: number;
    icon: string;
    rarity: "common" | "rare" | "epic" | "legendary";
    active: boolean;
    createdAt: Date;
}[]>;
export declare function getShopItem(id: number): Promise<{
    id: number;
    name: string;
    description: string;
    category: "badge" | "cosmetic" | "multiplier" | "boost";
    price: string;
    multiplierValue: string;
    durationHours: number;
    icon: string;
    rarity: "common" | "rare" | "epic" | "legendary";
    active: boolean;
    createdAt: Date;
}>;
export declare function purchaseShopItem(walletId: number, itemId: number, price: number, expiresAt?: Date): Promise<void>;
export declare function getMyPurchases(walletId: number): Promise<{
    purchase: {
        id: number;
        walletId: number;
        itemId: number;
        pricePaid: string;
        expiresAt: Date;
        createdAt: Date;
    };
    item: {
        id: number;
        name: string;
        description: string;
        category: "badge" | "cosmetic" | "multiplier" | "boost";
        price: string;
        multiplierValue: string;
        durationHours: number;
        icon: string;
        rarity: "common" | "rare" | "epic" | "legendary";
        active: boolean;
        createdAt: Date;
    };
}[]>;
export declare function getActivePremium(walletId: number): Promise<{
    id: number;
    walletId: number;
    startedAt: Date;
    expiresAt: Date;
    pricePaid: string;
    active: boolean;
    createdAt: Date;
}>;
export declare function createPremiumSubscription(walletId: number, price: number): Promise<void>;
export declare function getActiveTasks(): Promise<{
    id: number;
    title: string;
    description: string;
    reward: string;
    taskType: "custom" | "twitter_follow" | "twitter_like" | "twitter_retweet" | "telegram" | "discord";
    targetUrl: string;
    active: boolean;
    createdAt: Date;
}[]>;
export declare function getCompletedTaskIds(walletId: number): Promise<number[]>;
export declare function completeTask(walletId: number, taskId: number, reward: number): Promise<void>;
export declare function getAdminSetting(key: string): Promise<string>;
export declare function setAdminSetting(key: string, value: string): Promise<void>;
export declare function getPendingWithdrawals(): Promise<{
    id: number;
    walletId: number;
    amount: string;
    toAddress: string;
    status: "pending" | "approved" | "rejected" | "completed";
    txHash: string;
    adminNote: string;
    createdAt: Date;
    updatedAt: Date;
}[]>;
export declare function getAllWithdrawals(limit?: number): Promise<{
    id: number;
    walletId: number;
    amount: string;
    toAddress: string;
    status: "pending" | "approved" | "rejected" | "completed";
    txHash: string;
    adminNote: string;
    createdAt: Date;
    updatedAt: Date;
}[]>;
export declare function updateWithdrawalStatus(id: number, status: "approved" | "rejected" | "completed", txHash?: string, adminNote?: string): Promise<void>;
export declare function getAdminStats(): Promise<{
    totalUsers: number;
    totalWallets: number;
    totalClaims: number;
    totalEarned: string;
    pendingWithdrawals: number;
}>;
export declare function seedShopItems(): Promise<void>;
export declare function seedTasks(): Promise<void>;
//# sourceMappingURL=db.d.ts.map