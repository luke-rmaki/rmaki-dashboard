CREATE TABLE `integration_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`source` text NOT NULL,
	`cache_key` text NOT NULL,
	`payload` text NOT NULL,
	`fetched_at` integer NOT NULL,
	`last_success_at` integer,
	`last_error` text,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `integration_snapshots_source_cache_key_unique` ON `integration_snapshots` (`source`,`cache_key`);--> statement-breakpoint
CREATE INDEX `integration_snapshots_source_fetched_at_idx` ON `integration_snapshots` (`source`,`fetched_at`);--> statement-breakpoint
CREATE TABLE `mutation_receipts` (
	`mutation_id` text PRIMARY KEY NOT NULL,
	`operation` text NOT NULL,
	`outcome` text NOT NULL,
	`response` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `operational_state` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`endpoint` text NOT NULL,
	`p256dh` text NOT NULL,
	`auth` text NOT NULL,
	`preferences` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`last_success_at` integer,
	`last_failure_at` integer,
	`last_error_code` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `push_subscriptions_endpoint_unique` ON `push_subscriptions` (`endpoint`);--> statement-breakpoint
CREATE TABLE `twos_pending_operations` (
	`id` text PRIMARY KEY NOT NULL,
	`operation` text NOT NULL,
	`thing_id` text,
	`list_id` text,
	`expected_updated` text,
	`payload` text NOT NULL,
	`state` text DEFAULT 'pending' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`last_error` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `twos_pending_operations_state_created_at_idx` ON `twos_pending_operations` (`state`,`created_at`);--> statement-breakpoint
CREATE INDEX `twos_pending_operations_thing_id_idx` ON `twos_pending_operations` (`thing_id`);