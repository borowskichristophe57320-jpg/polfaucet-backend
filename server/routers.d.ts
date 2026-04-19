export declare const appRouter: import("@trpc/server").TRPCBuiltRouter<{
    ctx: import("./_core/context").TrpcContext;
    meta: object;
    errorShape: import("@trpc/server").TRPCDefaultErrorShape;
    transformer: false;
}, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
    system: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        health: import("@trpc/server").TRPCQueryProcedure<{
            input: {
                timestamp: number;
            };
            output: {
                ok: boolean;
            };
            meta: object;
        }>;
        notifyOwner: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                title: string;
                content: string;
            };
            output: {
                readonly success: boolean;
            };
            meta: object;
        }>;
    }>>;
    auth: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        me: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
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
            };
            meta: object;
        }>;
        logout: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                readonly success: true;
            };
            meta: object;
        }>;
    }>>;
    wallet: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        connect: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                address: string;
                referredBy?: string;
            };
            output: {
                wallet: {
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
                };
                user: {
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
                };
                isPremium: boolean;
            };
            meta: object;
        }>;
        me: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                wallet: {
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
                };
                user: {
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
                };
                isPremium: boolean;
                premiumExpiry: Date;
                miningActive: boolean;
            };
            meta: object;
        }>;
        disconnect: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                success: boolean;
            };
            meta: object;
        }>;
    }>>;
    faucet: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        status: import("@trpc/server").TRPCQueryProcedure<{
            input: {
                address: string;
            };
            output: {
                canClaim: boolean;
                nextClaimAt: Date;
                cooldownMs: number;
            };
            meta: object;
        }>;
        claim: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                amount: number;
                bonusAmount: number;
                streak: number;
                claim: {
                    id: number;
                    walletId: number;
                    amount: string;
                    bonusAmount: string;
                    bonusType: string;
                    txHash: string;
                    createdAt: Date;
                };
            };
            meta: object;
        }>;
        history: import("@trpc/server").TRPCQueryProcedure<{
            input: {
                limit?: number;
            };
            output: {
                id: number;
                walletId: number;
                amount: string;
                bonusAmount: string;
                bonusType: string;
                txHash: string;
                createdAt: Date;
            }[];
            meta: object;
        }>;
    }>>;
    referral: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        myStats: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                referralCode: string;
                referralLink: string;
                totalReferrals: number;
                totalCommission: number;
                referrals: {
                    id: number;
                    referrerCode: string;
                    referredAddress: string;
                    commissionEarned: string;
                    createdAt: Date;
                }[];
            };
            meta: object;
        }>;
        leaderboard: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: any;
            meta: object;
        }>;
    }>>;
    leaderboard: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        top: import("@trpc/server").TRPCQueryProcedure<{
            input: {
                limit?: number;
            };
            output: {
                address: string;
                totalEarned: string;
                claimStreak: number;
                referralCode: string;
            }[];
            meta: object;
        }>;
    }>>;
    lottery: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        today: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                id: number;
                drawDate: string;
                winnerWalletId: number;
                prizeAmount: string;
                totalTickets: number;
                drawn: boolean;
                createdAt: Date;
            };
            meta: object;
        }>;
        myTickets: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: number;
            meta: object;
        }>;
        buyTickets: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                count: number;
            };
            output: {
                ticketsBought: number;
                costPaid: number;
            };
            meta: object;
        }>;
    }>>;
    mining: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        status: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                active: boolean;
                pendingPOL: number;
                sessionId: any;
                startedAt?: undefined;
            } | {
                active: boolean;
                pendingPOL: number;
                sessionId: number;
                startedAt: Date;
            };
            meta: object;
        }>;
        start: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                session: {
                    id: number;
                    walletId: number;
                    startedAt: Date;
                    lastCollectedAt: Date;
                    totalCollected: string;
                    active: boolean;
                };
                alreadyActive: boolean;
            };
            meta: object;
        }>;
        collect: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                collected: number;
            };
            meta: object;
        }>;
        stop: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                collected: number;
            };
            meta: object;
        }>;
    }>>;
    shop: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        items: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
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
            }[];
            meta: object;
        }>;
        myPurchases: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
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
            }[];
            meta: object;
        }>;
        buy: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                itemId: number;
            };
            output: {
                success: boolean;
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
                expiresAt: Date;
            };
            meta: object;
        }>;
    }>>;
    premium: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        status: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                isPremium: boolean;
                expiresAt: Date;
            };
            meta: object;
        }>;
        subscribe: import("@trpc/server").TRPCMutationProcedure<{
            input: void;
            output: {
                success: boolean;
                expiresAt: Date;
            };
            meta: object;
        }>;
    }>>;
    tasks: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        list: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                completed: boolean;
                id: number;
                title: string;
                description: string;
                reward: string;
                taskType: "custom" | "twitter_follow" | "twitter_like" | "twitter_retweet" | "telegram" | "discord";
                targetUrl: string;
                active: boolean;
                createdAt: Date;
            }[];
            meta: object;
        }>;
        complete: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                taskId: number;
            };
            output: {
                reward: number;
            };
            meta: object;
        }>;
    }>>;
    withdrawal: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        request: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                amount: number;
                toAddress: string;
            };
            output: {
                success: boolean;
            };
            meta: object;
        }>;
        myRequests: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                id: number;
                walletId: number;
                amount: string;
                toAddress: string;
                status: "pending" | "approved" | "rejected" | "completed";
                txHash: string;
                adminNote: string;
                createdAt: Date;
                updatedAt: Date;
            }[];
            meta: object;
        }>;
    }>>;
    admin: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        stats: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                totalUsers: number;
                totalWallets: number;
                totalClaims: number;
                totalEarned: string;
                pendingWithdrawals: number;
            };
            meta: object;
        }>;
        pendingWithdrawals: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                id: number;
                walletId: number;
                amount: string;
                toAddress: string;
                status: "pending" | "approved" | "rejected" | "completed";
                txHash: string;
                adminNote: string;
                createdAt: Date;
                updatedAt: Date;
            }[];
            meta: object;
        }>;
        allWithdrawals: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                id: number;
                walletId: number;
                amount: string;
                toAddress: string;
                status: "pending" | "approved" | "rejected" | "completed";
                txHash: string;
                adminNote: string;
                createdAt: Date;
                updatedAt: Date;
            }[];
            meta: object;
        }>;
        updateWithdrawal: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                id: number;
                status: "approved" | "rejected" | "completed";
                txHash?: string;
                adminNote?: string;
            };
            output: {
                success: boolean;
            };
            meta: object;
        }>;
        getSetting: import("@trpc/server").TRPCQueryProcedure<{
            input: {
                key: string;
            };
            output: string;
            meta: object;
        }>;
        setSetting: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                key: string;
                value: string;
            };
            output: {
                success: boolean;
            };
            meta: object;
        }>;
        allUsers: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                address: string;
                totalEarned: string;
                claimStreak: number;
                referralCode: string;
            }[];
            meta: object;
        }>;
        addShopItem: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                name: string;
                price: number;
                category: "badge" | "cosmetic" | "multiplier" | "boost";
                description?: string;
                multiplierValue?: number;
                durationHours?: number;
                icon?: string;
                rarity?: "common" | "rare" | "epic" | "legendary";
            };
            output: {
                success: boolean;
            };
            meta: object;
        }>;
        addTask: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                title: string;
                reward: number;
                taskType: "custom" | "twitter_follow" | "twitter_like" | "twitter_retweet" | "telegram" | "discord";
                description?: string;
                targetUrl?: string;
            };
            output: {
                success: boolean;
            };
            meta: object;
        }>;
        updateFaucetSettings: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                claimAmount?: number;
                cooldownHours?: number;
            };
            output: {
                success: boolean;
            };
            meta: object;
        }>;
    }>>;
    emailAuth: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        register: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                email: string;
                password: string;
                name?: string;
                referredBy?: string;
            };
            output: {
                success: boolean;
                user: {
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
                };
                wallet: {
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
                };
            };
            meta: object;
        }>;
        loginEmail: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                email: string;
                password: string;
            };
            output: {
                success: boolean;
                user: {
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
                };
                wallet: {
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
                };
                isPremium: boolean;
            };
            meta: object;
        }>;
    }>>;
    autosurf: import("@trpc/server").TRPCBuiltRouter<{
        ctx: import("./_core/context").TrpcContext;
        meta: object;
        errorShape: import("@trpc/server").TRPCDefaultErrorShape;
        transformer: false;
    }, import("@trpc/server").TRPCDecorateCreateRouterOptions<{
        status: import("@trpc/server").TRPCQueryProcedure<{
            input: void;
            output: {
                pagesViewed: number;
                dailyLimit: number;
                canSurf: boolean;
                totalEarned?: undefined;
                lastPopAt?: undefined;
            } | {
                pagesViewed: number;
                dailyLimit: number;
                canSurf: boolean;
                totalEarned: string;
                lastPopAt: number;
            };
            meta: object;
        }>;
        creditPage: import("@trpc/server").TRPCMutationProcedure<{
            input: {
                triggerPop?: boolean;
            };
            output: {
                reward: number;
                pagesViewed: number;
            };
            meta: object;
        }>;
    }>>;
}>>;
export type AppRouter = typeof appRouter;
//# sourceMappingURL=routers.d.ts.map