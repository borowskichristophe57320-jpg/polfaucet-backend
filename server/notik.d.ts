/**
 * Notik Push Notification Helper
 * Sends push notifications to users via the Notik platform
 */
export type NotikEventType = "claim_success" | "lottery_win" | "withdrawal_approved" | "withdrawal_rejected" | "referral_joined" | "mining_reward" | "premium_activated" | "daily_reminder";
interface NotikNotification {
    title: string;
    message: string;
    userId?: string;
    data?: Record<string, string | number>;
    icon?: string;
    url?: string;
}
/**
 * Send a push notification via Notik
 */
export declare function sendNotikNotification(notification: NotikNotification): Promise<boolean>;
/**
 * Broadcast notification to all subscribers
 */
export declare function broadcastNotikNotification(notification: Omit<NotikNotification, "userId">): Promise<boolean>;
/**
 * Validate the Notik API key
 */
export declare function validateNotikKey(): Promise<{
    valid: boolean;
    info?: unknown;
}>;
export declare const NotikTemplates: {
    claimSuccess: (amount: number) => {
        title: string;
        message: string;
        url: string;
    };
    lotteryWin: (amount: number) => {
        title: string;
        message: string;
        url: string;
    };
    withdrawalApproved: (amount: number) => {
        title: string;
        message: string;
        url: string;
    };
    withdrawalRejected: (reason?: string) => {
        title: string;
        message: string;
        url: string;
    };
    referralJoined: (referralName: string) => {
        title: string;
        message: string;
        url: string;
    };
    miningReward: (amount: number) => {
        title: string;
        message: string;
        url: string;
    };
    premiumActivated: () => {
        title: string;
        message: string;
        url: string;
    };
    dailyReminder: () => {
        title: string;
        message: string;
        url: string;
    };
    lotteryDraw: (winner: string, amount: number) => {
        title: string;
        message: string;
        url: string;
    };
};
export {};
//# sourceMappingURL=notik.d.ts.map