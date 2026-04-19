CREATE TABLE `admin_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(64) NOT NULL,
	`value` text NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `admin_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `admin_settings_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `claims` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`bonusAmount` decimal(20,8) NOT NULL DEFAULT '0',
	`bonusType` varchar(64),
	`txHash` varchar(66),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `claims_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lottery_draws` (
	`id` int AUTO_INCREMENT NOT NULL,
	`drawDate` varchar(10) NOT NULL,
	`winnerWalletId` int,
	`prizeAmount` decimal(20,8) NOT NULL DEFAULT '0',
	`totalTickets` int NOT NULL DEFAULT 0,
	`drawn` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lottery_draws_id` PRIMARY KEY(`id`),
	CONSTRAINT `lottery_draws_drawDate_unique` UNIQUE(`drawDate`)
);
--> statement-breakpoint
CREATE TABLE `lottery_tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`drawDate` varchar(10) NOT NULL,
	`ticketCount` int NOT NULL DEFAULT 1,
	`source` enum('claim','purchase') NOT NULL DEFAULT 'claim',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `lottery_tickets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mining_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`lastCollectedAt` timestamp NOT NULL DEFAULT (now()),
	`totalCollected` decimal(20,8) NOT NULL DEFAULT '0',
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `mining_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `premium_subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp NOT NULL,
	`pricePaid` decimal(20,8) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `premium_subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `referral_commissions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referrerCode` varchar(16) NOT NULL,
	`referredAddress` varchar(42) NOT NULL,
	`claimId` int NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`level` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referral_commissions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `referral_contests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`startDate` timestamp NOT NULL,
	`endDate` timestamp NOT NULL,
	`prizeFirst` decimal(20,8) NOT NULL DEFAULT '0',
	`prizeSecond` decimal(20,8) NOT NULL DEFAULT '0',
	`prizeThird` decimal(20,8) NOT NULL DEFAULT '0',
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referral_contests_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `referrals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`referrerCode` varchar(16) NOT NULL,
	`referredAddress` varchar(42) NOT NULL,
	`commissionEarned` decimal(20,8) NOT NULL DEFAULT '0',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `referrals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`description` text,
	`category` enum('badge','cosmetic','multiplier','boost') NOT NULL,
	`price` decimal(20,8) NOT NULL,
	`multiplierValue` decimal(5,2) DEFAULT '1.00',
	`durationHours` int NOT NULL DEFAULT 0,
	`icon` varchar(64),
	`rarity` enum('common','rare','epic','legendary') NOT NULL DEFAULT 'common',
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `shop_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shop_purchases` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`itemId` int NOT NULL,
	`pricePaid` decimal(20,8) NOT NULL,
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `shop_purchases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `task_completions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`taskId` int NOT NULL,
	`reward` decimal(20,8) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `task_completions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`reward` decimal(20,8) NOT NULL,
	`taskType` enum('twitter_follow','twitter_like','twitter_retweet','telegram','discord','custom') NOT NULL,
	`targetUrl` text,
	`active` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `wallets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`address` varchar(42) NOT NULL,
	`polBalance` decimal(20,8) NOT NULL DEFAULT '0',
	`totalEarned` decimal(20,8) NOT NULL DEFAULT '0',
	`totalWithdrawn` decimal(20,8) NOT NULL DEFAULT '0',
	`claimStreak` int NOT NULL DEFAULT 0,
	`lastClaimAt` timestamp,
	`referralCode` varchar(16) NOT NULL,
	`referredBy` varchar(16),
	`rewardMultiplier` decimal(5,2) NOT NULL DEFAULT '1.00',
	`equippedItems` text DEFAULT ('[]'),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `wallets_id` PRIMARY KEY(`id`),
	CONSTRAINT `wallets_address_unique` UNIQUE(`address`),
	CONSTRAINT `wallets_referralCode_unique` UNIQUE(`referralCode`)
);
--> statement-breakpoint
CREATE TABLE `withdrawal_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`walletId` int NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`toAddress` varchar(42) NOT NULL,
	`status` enum('pending','approved','rejected','completed') NOT NULL DEFAULT 'pending',
	`txHash` varchar(66),
	`adminNote` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `withdrawal_requests_id` PRIMARY KEY(`id`)
);
