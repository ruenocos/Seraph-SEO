import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';

export const knowledgeBase = sqliteTable('knowledge_base', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  companyDescription: text('company_description').notNull().default(''),
  tone: text('tone').notNull().default(''),
  targetAudience: text('target_audience').notNull().default(''),
  coreTopics: text('core_topics').notNull().default('[]'),
  mainKeywords: text('main_keywords').notNull().default('[]'),
  competitors: text('competitors').notNull().default('[]'),
  language: text('language').notNull().default('nl_NL'),
  updatedAt: integer('updated_at').notNull().default(0),
});

export const pages = sqliteTable('pages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  wpPostId: integer('wp_post_id').notNull(),
  url: text('url').notNull(),
  title: text('title').notNull(),
  postType: text('post_type').notNull(),
  postStatus: text('post_status').notNull(),
  lastSyncedAt: integer('last_synced_at').notNull(),
});

export const gscCache = sqliteTable('gsc_cache', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  pageId: integer('page_id').notNull().references(() => pages.id),
  dateRange: text('date_range').notNull(),
  clicks: integer('clicks').notNull().default(0),
  impressions: integer('impressions').notNull().default(0),
  ctr: real('ctr').notNull().default(0),
  avgPosition: real('avg_position').notNull().default(0),
  topQueries: text('top_queries').notNull().default('[]'),
  cachedAt: integer('cached_at').notNull(),
});

export const pageScores = sqliteTable('page_scores', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  pageId: integer('page_id').notNull().references(() => pages.id),
  totalScore: integer('total_score').notNull().default(0),
  gscScore: integer('gsc_score').notNull().default(0),
  metaScore: integer('meta_score').notNull().default(0),
  structureScore: integer('structure_score').notNull().default(0),
  technicalScore: integer('technical_score').notNull().default(0),
  linkingScore: integer('linking_score').notNull().default(0),
  scoredAt: integer('scored_at').notNull(),
});

export const aiRecommendations = sqliteTable('ai_recommendations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  pageId: integer('page_id').notNull().references(() => pages.id),
  recommendations: text('recommendations').notNull().default('[]'),
  generatedAt: integer('generated_at').notNull(),
});

export const articleDrafts = sqliteTable('article_drafts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  mode: text('mode').notNull(),
  title: text('title').notNull().default(''),
  content: text('content').notNull().default(''),
  focusKeyword: text('focus_keyword').notNull().default(''),
  metaDescription: text('meta_description').notNull().default(''),
  seoTitle: text('seo_title').notNull().default(''),
  canonical: text('canonical').notNull().default(''),
  status: text('status').notNull().default('draft'),
  wpPostId: integer('wp_post_id'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
});

export const auditQueue = sqliteTable('audit_queue', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  status: text('status').notNull().default('pending'),
  triggeredAt: integer('triggered_at').notNull(),
  completedAt: integer('completed_at'),
  error: text('error'),
});

export const tokenUsage = sqliteTable('token_usage', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  operation: text('operation').notNull(),
  tokensUsed: integer('tokens_used').notNull(),
  estimatedCostEur: real('estimated_cost_eur').notNull(),
  provider: text('provider').notNull(),
  createdAt: integer('created_at').notNull(),
});
