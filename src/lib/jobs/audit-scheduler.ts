import cron from 'node-cron';
import { db } from '@/db';
import { auditQueue, pages, gscCache, pageScores } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { fetchAllPublishedPosts } from '@/connectors/wordpress/client';
import { getPagePerformance, getSitePerformance } from '@/connectors/gsc/client';
import { scoreAll } from '@/lib/scoring';

// Module-level guard — only start the scheduler once
let schedulerStarted = false;

export function startAuditScheduler(): void {
  if (schedulerStarted) return;
  schedulerStarted = true;

  cron.schedule('* * * * *', async () => {
    await runAuditJob();
  });

  console.log('[audit-scheduler] Started — polling every 60s');
}

async function runAuditJob(): Promise<void> {
  // Check if any job is already running
  const running = await db
    .select()
    .from(auditQueue)
    .where(eq(auditQueue.status, 'running'))
    .limit(1);

  if (running.length > 0) return; // already running

  // Pick oldest pending job
  const pending = await db
    .select()
    .from(auditQueue)
    .where(eq(auditQueue.status, 'pending'))
    .orderBy(auditQueue.triggeredAt)
    .limit(1);

  if (pending.length === 0) return; // nothing to do

  const job = pending[0];

  // Mark as running
  await db
    .update(auditQueue)
    .set({ status: 'running' })
    .where(eq(auditQueue.id, job.id));

  try {
    console.log(`[audit-scheduler] Processing job ${job.id}`);

    // 1. Fetch all published WordPress posts
    const wpPosts = await fetchAllPublishedPosts();
    console.log(`[audit-scheduler] Found ${wpPosts.length} published posts`);

    // 2. Get site-wide GSC performance for CTR comparison
    let siteAvgCtr = 0;
    try {
      const siteSummary = await getSitePerformance(90);
      siteAvgCtr = siteSummary.ctr;
    } catch {
      console.warn('[audit-scheduler] Could not fetch site GSC data — CTR comparison disabled');
    }

    // 3. Fetch all existing pages for inbound link counting
    const allPageUrls = wpPosts.map(p => p.link);

    // 4. Process each post
    for (const wpPost of wpPosts) {
      try {
        // Upsert into pages table
        const existingPage = await db
          .select()
          .from(pages)
          .where(eq(pages.wpPostId, wpPost.id))
          .limit(1);

        let pageId: number;

        if (existingPage.length > 0) {
          await db
            .update(pages)
            .set({
              url: wpPost.link,
              title: wpPost.title.rendered,
              postType: wpPost.type,
              postStatus: wpPost.status,
              lastSyncedAt: Date.now(),
            })
            .where(eq(pages.id, existingPage[0].id));
          pageId = existingPage[0].id;
        } else {
          const inserted = await db
            .insert(pages)
            .values({
              wpPostId: wpPost.id,
              url: wpPost.link,
              title: wpPost.title.rendered,
              postType: wpPost.type,
              postStatus: wpPost.status,
              lastSyncedAt: Date.now(),
            })
            .returning({ id: pages.id });
          pageId = inserted[0].id;
        }

        // 5. Fetch GSC data (use cache if <24h old)
        const existingCache = await db
          .select()
          .from(gscCache)
          .where(eq(gscCache.pageId, pageId))
          .limit(1);

        const cacheAgeMs = existingCache.length > 0
          ? Date.now() - existingCache[0].cachedAt
          : Infinity;
        const cacheValidMs = 24 * 60 * 60 * 1000; // 24 hours

        let gscData = {
          clicks: 0,
          impressions: 0,
          ctr: 0,
          avgPosition: 0,
          topQueries: [] as Array<{ query: string; clicks: number; impressions: number; position: number }>,
          isIndexed: false,
        };

        if (cacheAgeMs < cacheValidMs && existingCache.length > 0) {
          const cached = existingCache[0];
          gscData = {
            clicks: cached.clicks,
            impressions: cached.impressions,
            ctr: cached.ctr,
            avgPosition: cached.avgPosition,
            topQueries: JSON.parse(cached.topQueries) as typeof gscData.topQueries,
            isIndexed: cached.impressions > 0,
          };
        } else {
          try {
            const perf = await getPagePerformance(wpPost.link, 90);
            gscData = {
              clicks: perf.clicks,
              impressions: perf.impressions,
              ctr: perf.ctr,
              avgPosition: perf.avgPosition,
              topQueries: perf.topQueries,
              isIndexed: perf.impressions > 0,
            };

            // Upsert GSC cache
            if (existingCache.length > 0) {
              await db
                .update(gscCache)
                .set({
                  clicks: gscData.clicks,
                  impressions: gscData.impressions,
                  ctr: gscData.ctr,
                  avgPosition: gscData.avgPosition,
                  topQueries: JSON.stringify(gscData.topQueries),
                  cachedAt: Date.now(),
                })
                .where(eq(gscCache.id, existingCache[0].id));
            } else {
              await db.insert(gscCache).values({
                pageId,
                dateRange: '90d',
                clicks: gscData.clicks,
                impressions: gscData.impressions,
                ctr: gscData.ctr,
                avgPosition: gscData.avgPosition,
                topQueries: JSON.stringify(gscData.topQueries),
                cachedAt: Date.now(),
              });
            }
          } catch {
            console.warn(`[audit-scheduler] GSC data unavailable for ${wpPost.link}`);
          }
        }

        // 6. Count inbound links from other pages
        let inboundLinkCount = 0;
        for (const otherUrl of allPageUrls) {
          if (otherUrl === wpPost.link) continue;
          const otherPost = wpPosts.find(p => p.link === otherUrl);
          if (otherPost?.content.rendered.includes(wpPost.link)) {
            inboundLinkCount++;
          }
        }

        // 7. Run all 5 scoring dimensions
        const meta = wpPost.meta;
        const scores = scoreAll({
          gsc: {
            clicks: gscData.clicks,
            impressions: gscData.impressions,
            ctr: gscData.ctr,
            avgPosition: gscData.avgPosition,
            siteAvgCtr,
          },
          meta: {
            focusKeyword: meta._yoast_wpseo_focuskw,
            metaDescription: meta._yoast_wpseo_metadesc,
            seoTitle: meta._yoast_wpseo_title,
          },
          structure: {
            contentHtml: wpPost.content.rendered,
            focusKeyword: meta._yoast_wpseo_focuskw,
          },
          technical: {
            isIndexed: gscData.isIndexed,
            canonicalUrl: meta._yoast_wpseo_canonical,
            noindex: meta['_yoast_wpseo_meta-robots-noindex'] === '1',
          },
          linking: { inboundLinkCount },
        });

        // 8. Upsert page_scores
        const existingScore = await db
          .select()
          .from(pageScores)
          .where(eq(pageScores.pageId, pageId))
          .limit(1);

        if (existingScore.length > 0) {
          await db
            .update(pageScores)
            .set({
              totalScore: scores.total,
              gscScore: scores.gsc,
              metaScore: scores.meta,
              structureScore: scores.structure,
              technicalScore: scores.technical,
              linkingScore: scores.linking,
              scoredAt: Date.now(),
            })
            .where(eq(pageScores.id, existingScore[0].id));
        } else {
          await db.insert(pageScores).values({
            pageId,
            totalScore: scores.total,
            gscScore: scores.gsc,
            metaScore: scores.meta,
            structureScore: scores.structure,
            technicalScore: scores.technical,
            linkingScore: scores.linking,
            scoredAt: Date.now(),
          });
        }
      } catch (postError) {
        console.error(`[audit-scheduler] Error processing post ${wpPost.id}:`, postError);
      }
    }

    // 9. Mark job as done
    await db
      .update(auditQueue)
      .set({ status: 'done', completedAt: Date.now() })
      .where(eq(auditQueue.id, job.id));

    console.log(`[audit-scheduler] Job ${job.id} complete — ${wpPosts.length} posts scored`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[audit-scheduler] Job ${job.id} failed:`, error);
    await db
      .update(auditQueue)
      .set({ status: 'failed', completedAt: Date.now(), error: message })
      .where(eq(auditQueue.id, job.id));
  }
}
