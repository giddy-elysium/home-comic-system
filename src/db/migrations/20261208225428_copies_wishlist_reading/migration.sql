CREATE TABLE `copies` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`issue_id` integer NOT NULL,
	`edition_id` integer,
	`condition` text,
	`grade` real,
	`certificate` text,
	`signature` text,
	`location` text,
	`price_paid_cents` integer,
	`purchase_date` text,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_copies_issue_id_issues_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`),
	CONSTRAINT `fk_copies_edition_id_editions_id_fk` FOREIGN KEY (`edition_id`) REFERENCES `editions`(`id`),
	CONSTRAINT "copies_price" CHECK("price_paid_cents" IS NULL OR "price_paid_cents" >= 0),
	CONSTRAINT "copies_purchase_date" CHECK("purchase_date" IS NULL OR "purchase_date" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);
--> statement-breakpoint
CREATE TABLE `reading_statuses` (
	`issue_id` integer PRIMARY KEY,
	`read` integer NOT NULL,
	`rating` integer,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_reading_statuses_issue_id_issues_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`),
	CONSTRAINT "reading_rating" CHECK("rating" IS NULL OR "rating" BETWEEN 1 AND 5)
);
--> statement-breakpoint
CREATE TABLE `wishlist_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`issue_id` integer NOT NULL,
	`edition_id` integer,
	`created_at` integer NOT NULL,
	`acquired_at` integer,
	CONSTRAINT `fk_wishlist_entries_issue_id_issues_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`),
	CONSTRAINT `fk_wishlist_entries_edition_id_editions_id_fk` FOREIGN KEY (`edition_id`) REFERENCES `editions`(`id`)
);
--> statement-breakpoint
CREATE INDEX `copies_issue_idx` ON `copies` (`issue_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `wishlist_one_open_idx` ON `wishlist_entries` (`issue_id`,coalesce("edition_id", 0)) WHERE "wishlist_entries"."acquired_at" IS NULL;--> statement-breakpoint
INSERT INTO `copies` (`issue_id`, `edition_id`, `created_at`, `updated_at`) SELECT `issue_id`, NULL, `updated_at`, `updated_at` FROM `issue_statuses` WHERE `status` = 'owned';--> statement-breakpoint
INSERT INTO `wishlist_entries` (`issue_id`, `edition_id`, `created_at`) SELECT `issue_id`, NULL, `updated_at` FROM `issue_statuses` WHERE `status` = 'wanted';--> statement-breakpoint
DROP TABLE `issue_statuses`;