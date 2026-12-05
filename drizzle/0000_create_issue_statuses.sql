CREATE TABLE `issue_statuses` (
	`series_id` text NOT NULL,
	`issue_number` integer NOT NULL,
	`status` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`series_id`, `issue_number`)
);
