CREATE TABLE `facilities` (
	`id` varchar(64) NOT NULL,
	`sourceId` varchar(32) NOT NULL,
	`sourceRef` varchar(64) NOT NULL,
	`name` varchar(300) NOT NULL,
	`category` enum('hospital','clinic','diagnostic','pharmacy') NOT NULL,
	`subtype` varchar(80),
	`speciality` varchar(300),
	`lat` double NOT NULL,
	`lng` double NOT NULL,
	`street` varchar(300),
	`locality` varchar(150),
	`postcode` varchar(16),
	`addressFull` varchar(500),
	`phone` varchar(200),
	`website` varchar(500),
	`openingHours` varchar(500),
	`operator` varchar(200),
	`emergencyTag` varchar(16),
	`sourceUpdatedAt` timestamp,
	`sourceCheckDate` varchar(16),
	`fetchedAt` timestamp NOT NULL,
	`verificationStatus` enum('verified','source_listed','unavailable') NOT NULL DEFAULT 'source_listed',
	`verifiedAt` timestamp,
	`active` boolean NOT NULL DEFAULT true,
	CONSTRAINT `facilities_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `listing_reports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`facilityId` varchar(64) NOT NULL,
	`reason` enum('wrong_phone','wrong_address','closed','wrong_location','wrong_category','duplicate','other') NOT NULL,
	`details` varchar(1000),
	`status` enum('open','reviewed','resolved','rejected') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `listing_reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `source_runs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` varchar(32) NOT NULL,
	`status` enum('running','success','failed') NOT NULL,
	`trigger` varchar(16) NOT NULL,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`finishedAt` timestamp,
	`fetched` int NOT NULL DEFAULT 0,
	`upserted` int NOT NULL DEFAULT 0,
	`deactivated` int NOT NULL DEFAULT 0,
	`excludedNoName` int NOT NULL DEFAULT 0,
	`sourceTimestamp` varchar(40),
	`error` text,
	CONSTRAINT `source_runs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `fac_cat` ON `facilities` (`category`,`active`);--> statement-breakpoint
CREATE INDEX `fac_name` ON `facilities` (`name`);