import {
  bigint,
  boolean,
  decimal,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

// ─── Core Users ────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
  // Email/password auth
  passwordHash: varchar("passwordHash", { length: 256 }),
  emailVerified: boolean("emailVerified").default(false).notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Wallets ───────────────────────────────────────────────────────────────────
export const wallets = mysqlTable("wallets", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  address: varchar("address", { length: 42 }).notNull().unique(),
  // POL balance accumulated (stored as string to avoid float issues)
  polBalance: decimal("polBalance", { precision: 20, scale: 8 }).default("0").notNull(),
  totalEarned: decimal("totalEarned", { precision: 20, scale: 8 }).default("0").notNull(),
  totalWithdrawn: decimal("totalWithdrawn", { precision: 20, scale: 8 }).default("0").notNull(),
  // Streak & loyalty
  claimStreak: int("claimStreak").default(0).notNull(),
  lastClaimAt: timestamp("lastClaimAt"),
  // Referral
  referralCode: varchar("referralCode", { length: 16 }).notNull().unique(),
  referredBy: varchar("referredBy", { length: 16 }),
  // Multiplier from shop items
  rewardMultiplier: decimal("rewardMultiplier", { precision: 5, scale: 2 }).default("1.00").notNull(),
  // Avatar / cosmetics (JSON array of item IDs)
  equippedItems: text("equippedItems"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Wallet = typeof wallets.$inferSelect;

// ─── Claims (Faucet) ───────────────────────────────────────────────────────────
export const claims = mysqlTable("claims", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  bonusAmount: decimal("bonusAmount", { precision: 20, scale: 8 }).default("0").notNull(),
  // streak bonus, weekend bonus, etc.
  bonusType: varchar("bonusType", { length: 64 }),
  txHash: varchar("txHash", { length: 66 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Claim = typeof claims.$inferSelect;

// ─── Referrals ─────────────────────────────────────────────────────────────────
export const referrals = mysqlTable("referrals", {
  id: int("id").autoincrement().primaryKey(),
  referrerCode: varchar("referrerCode", { length: 16 }).notNull(),
  referredAddress: varchar("referredAddress", { length: 42 }).notNull(),
  // Total commission earned from this referral
  commissionEarned: decimal("commissionEarned", { precision: 20, scale: 8 }).default("0").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Referral = typeof referrals.$inferSelect;

// ─── Referral Commissions Log ──────────────────────────────────────────────────
export const referralCommissions = mysqlTable("referral_commissions", {
  id: int("id").autoincrement().primaryKey(),
  referrerCode: varchar("referrerCode", { length: 16 }).notNull(),
  referredAddress: varchar("referredAddress", { length: 42 }).notNull(),
  claimId: int("claimId").notNull(),
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  level: int("level").default(1).notNull(), // 1 = direct, 2 = parrain du parrain
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Lottery ───────────────────────────────────────────────────────────────────
export const lotteryTickets = mysqlTable("lottery_tickets", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  drawDate: varchar("drawDate", { length: 10 }).notNull(), // YYYY-MM-DD
  ticketCount: int("ticketCount").default(1).notNull(),
  source: mysqlEnum("source", ["claim", "purchase"]).default("claim").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const lotteryDraws = mysqlTable("lottery_draws", {
  id: int("id").autoincrement().primaryKey(),
  drawDate: varchar("drawDate", { length: 10 }).notNull().unique(),
  winnerWalletId: int("winnerWalletId"),
  prizeAmount: decimal("prizeAmount", { precision: 20, scale: 8 }).default("0").notNull(),
  totalTickets: int("totalTickets").default(0).notNull(),
  drawn: boolean("drawn").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Mining ────────────────────────────────────────────────────────────────────
export const miningSessions = mysqlTable("mining_sessions", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  lastCollectedAt: timestamp("lastCollectedAt").defaultNow().notNull(),
  totalCollected: decimal("totalCollected", { precision: 20, scale: 8 }).default("0").notNull(),
  active: boolean("active").default(true).notNull(),
});

export type MiningSession = typeof miningSessions.$inferSelect;

// ─── Shop Items ────────────────────────────────────────────────────────────────
export const shopItems = mysqlTable("shop_items", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 128 }).notNull(),
  description: text("description"),
  category: mysqlEnum("category", ["badge", "cosmetic", "multiplier", "boost"]).notNull(),
  price: decimal("price", { precision: 20, scale: 8 }).notNull(),
  // For multiplier items: the multiplier value
  multiplierValue: decimal("multiplierValue", { precision: 5, scale: 2 }).default("1.00"),
  // Duration in hours (0 = permanent)
  durationHours: int("durationHours").default(0).notNull(),
  icon: varchar("icon", { length: 64 }),
  rarity: mysqlEnum("rarity", ["common", "rare", "epic", "legendary"]).default("common").notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ShopItem = typeof shopItems.$inferSelect;

export const shopPurchases = mysqlTable("shop_purchases", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  itemId: int("itemId").notNull(),
  pricePaid: decimal("pricePaid", { precision: 20, scale: 8 }).notNull(),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Premium Subscriptions ─────────────────────────────────────────────────────
export const premiumSubscriptions = mysqlTable("premium_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  startedAt: timestamp("startedAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt").notNull(),
  pricePaid: decimal("pricePaid", { precision: 20, scale: 8 }).notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Tasks (Tâches rémunérées) ─────────────────────────────────────────────────
export const tasks = mysqlTable("tasks", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  reward: decimal("reward", { precision: 20, scale: 8 }).notNull(),
  taskType: mysqlEnum("taskType", ["twitter_follow", "twitter_like", "twitter_retweet", "telegram", "discord", "custom"]).notNull(),
  targetUrl: text("targetUrl"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const taskCompletions = mysqlTable("task_completions", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  taskId: int("taskId").notNull(),
  reward: decimal("reward", { precision: 20, scale: 8 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

// ─── Withdrawal Requests ───────────────────────────────────────────────────────
export const withdrawalRequests = mysqlTable("withdrawal_requests", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  amount: decimal("amount", { precision: 20, scale: 8 }).notNull(),
  toAddress: varchar("toAddress", { length: 42 }).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected", "completed"]).default("pending").notNull(),
  txHash: varchar("txHash", { length: 66 }),
  adminNote: text("adminNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Admin Settings ────────────────────────────────────────────────────────────
export const adminSettings = mysqlTable("admin_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

// ─── Autosurf Sessions ───────────────────────────────────────────────────────
export const autosurfSessions = mysqlTable("autosurf_sessions", {
  id: int("id").autoincrement().primaryKey(),
  walletId: int("walletId").notNull(),
  sessionDate: varchar("sessionDate", { length: 10 }).notNull(), // YYYY-MM-DD
  pagesViewed: int("pagesViewed").default(0).notNull(),
  totalEarned: decimal("totalEarned", { precision: 20, scale: 8 }).default("0").notNull(),
  lastPopAt: bigint("lastPopAt", { mode: "number" }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AutosurfSession = typeof autosurfSessions.$inferSelect;

// ─── Referral Contest ─────────────────────────────────────────────────────────
export const referralContests = mysqlTable("referral_contests", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 256 }).notNull(),
  description: text("description"),
  startDate: timestamp("startDate").notNull(),
  endDate: timestamp("endDate").notNull(),
  prizeFirst: decimal("prizeFirst", { precision: 20, scale: 8 }).default("0").notNull(),
  prizeSecond: decimal("prizeSecond", { precision: 20, scale: 8 }).default("0").notNull(),
  prizeThird: decimal("prizeThird", { precision: 20, scale: 8 }).default("0").notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
