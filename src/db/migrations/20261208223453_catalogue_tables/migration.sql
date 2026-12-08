CREATE TABLE `editions` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`issue_id` integer NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`printing` integer DEFAULT 1 NOT NULL,
	`is_default` integer DEFAULT false NOT NULL,
	`image_url` text,
	`image_width` integer,
	`image_height` integer,
	`source` text NOT NULL,
	CONSTRAINT `fk_editions_issue_id_issues_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`),
	CONSTRAINT "editions_printing" CHECK("printing" >= 1)
);
--> statement-breakpoint
CREATE TABLE `issues` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`series_id` integer NOT NULL,
	`key` text NOT NULL,
	`label` text NOT NULL,
	`kind` text NOT NULL,
	`sort_key` real NOT NULL,
	`title` text NOT NULL,
	`release_date` text,
	`source` text NOT NULL,
	`source_url` text,
	CONSTRAINT `fk_issues_series_id_series_id_fk` FOREIGN KEY (`series_id`) REFERENCES `series`(`id`),
	CONSTRAINT "issues_release_date" CHECK("release_date" IS NULL OR "release_date" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]')
);
--> statement-breakpoint
CREATE TABLE `publishers` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`key` text NOT NULL UNIQUE,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `series` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`key` text NOT NULL UNIQUE,
	`publisher_id` integer NOT NULL,
	`title` text NOT NULL,
	`start_year` integer NOT NULL,
	`end_year` integer,
	`source` text NOT NULL,
	`source_url` text,
	CONSTRAINT `fk_series_publisher_id_publishers_id_fk` FOREIGN KEY (`publisher_id`) REFERENCES `publishers`(`id`),
	CONSTRAINT "series_years" CHECK("end_year" IS NULL OR "end_year" >= "start_year")
);
--> statement-breakpoint
DROP TABLE `issue_statuses`;--> statement-breakpoint
CREATE TABLE `issue_statuses` (
	`issue_id` integer PRIMARY KEY,
	`status` text NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_issue_statuses_issue_id_issues_id_fk` FOREIGN KEY (`issue_id`) REFERENCES `issues`(`id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `editions_issue_key_idx` ON `editions` (`issue_id`,`key`);--> statement-breakpoint
CREATE UNIQUE INDEX `editions_one_default_idx` ON `editions` (`issue_id`) WHERE "editions"."is_default" = 1;--> statement-breakpoint
CREATE UNIQUE INDEX `issues_series_key_idx` ON `issues` (`series_id`,`key`);--> statement-breakpoint
CREATE INDEX `series_publisher_idx` ON `series` (`publisher_id`);