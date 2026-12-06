CREATE TABLE "__drizzle_migrations" (
				id SERIAL PRIMARY KEY,
				hash text NOT NULL,
				created_at numeric
			);
CREATE TABLE `issue_statuses` (
	`series_id` text NOT NULL,
	`issue_number` integer NOT NULL,
	`status` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`series_id`, `issue_number`)
);
INSERT INTO __drizzle_migrations (id, hash, created_at) VALUES (NULL, '231dfb13293719a7f5403479ad7c264bac71803e91f86568354b80efd8aab602', 1796511820426);
INSERT INTO issue_statuses (series_id, issue_number, status, updated_at) VALUES ('new-mutants', 1, 'owned', 1764950400);
INSERT INTO issue_statuses (series_id, issue_number, status, updated_at) VALUES ('new-mutants', 2, 'owned', 1764954000);
INSERT INTO issue_statuses (series_id, issue_number, status, updated_at) VALUES ('new-mutants', 3, 'wanted', 1764957600);
INSERT INTO issue_statuses (series_id, issue_number, status, updated_at) VALUES ('new-mutants', 33, 'owned', 1764961200);
INSERT INTO issue_statuses (series_id, issue_number, status, updated_at) VALUES ('a-man-among-ye', 1, 'owned', 1764964800);
INSERT INTO issue_statuses (series_id, issue_number, status, updated_at) VALUES ('a-man-among-ye', 8, 'wanted', 1764968400);
