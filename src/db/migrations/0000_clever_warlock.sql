CREATE TABLE `ai_recommendations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`page_id` integer NOT NULL,
	`recommendations` text DEFAULT '[]' NOT NULL,
	`generated_at` integer NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `article_drafts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`mode` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`focus_keyword` text DEFAULT '' NOT NULL,
	`meta_description` text DEFAULT '' NOT NULL,
	`seo_title` text DEFAULT '' NOT NULL,
	`canonical` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`wp_post_id` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `audit_queue` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`triggered_at` integer NOT NULL,
	`completed_at` integer,
	`error` text
);
--> statement-breakpoint
CREATE TABLE `gsc_cache` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`page_id` integer NOT NULL,
	`date_range` text NOT NULL,
	`clicks` integer DEFAULT 0 NOT NULL,
	`impressions` integer DEFAULT 0 NOT NULL,
	`ctr` real DEFAULT 0 NOT NULL,
	`avg_position` real DEFAULT 0 NOT NULL,
	`top_queries` text DEFAULT '[]' NOT NULL,
	`cached_at` integer NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `knowledge_base` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`company_description` text DEFAULT '' NOT NULL,
	`tone` text DEFAULT '' NOT NULL,
	`target_audience` text DEFAULT '' NOT NULL,
	`core_topics` text DEFAULT '[]' NOT NULL,
	`main_keywords` text DEFAULT '[]' NOT NULL,
	`competitors` text DEFAULT '[]' NOT NULL,
	`language` text DEFAULT 'nl_NL' NOT NULL,
	`updated_at` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `page_scores` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`page_id` integer NOT NULL,
	`total_score` integer DEFAULT 0 NOT NULL,
	`gsc_score` integer DEFAULT 0 NOT NULL,
	`meta_score` integer DEFAULT 0 NOT NULL,
	`structure_score` integer DEFAULT 0 NOT NULL,
	`technical_score` integer DEFAULT 0 NOT NULL,
	`linking_score` integer DEFAULT 0 NOT NULL,
	`scored_at` integer NOT NULL,
	FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `pages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`wp_post_id` integer NOT NULL,
	`url` text NOT NULL,
	`title` text NOT NULL,
	`post_type` text NOT NULL,
	`post_status` text NOT NULL,
	`last_synced_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `token_usage` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`operation` text NOT NULL,
	`tokens_used` integer NOT NULL,
	`estimated_cost_eur` real NOT NULL,
	`provider` text NOT NULL,
	`created_at` integer NOT NULL
);
