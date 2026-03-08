import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { auditQueue, pages, pageScores } from '@/db/schema';
import { eq, asc, desc } from 'drizzle-orm';

// POST /api/audit — queue a new audit job
export async function POST() {
  await db.insert(auditQueue).values({
    status: 'pending',
    triggeredAt: Date.now(),
  });
  return NextResponse.json({ status: 'queued' });
}

// GET /api/audit — return all page scores sorted by total_score ASC
// Also handles GET /api/audit?progress to check current job status
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const progress = searchParams.get('progress');

  if (progress !== null) {
    // Return current audit job status
    const latestJob = await db
      .select()
      .from(auditQueue)
      .orderBy(desc(auditQueue.triggeredAt))
      .limit(1);

    return NextResponse.json(latestJob[0] ?? { status: 'none' });
  }

  // Return all page scores joined with page info
  const results = await db
    .select({
      pageId: pages.id,
      wpPostId: pages.wpPostId,
      url: pages.url,
      title: pages.title,
      postType: pages.postType,
      totalScore: pageScores.totalScore,
      gscScore: pageScores.gscScore,
      metaScore: pageScores.metaScore,
      structureScore: pageScores.structureScore,
      technicalScore: pageScores.technicalScore,
      linkingScore: pageScores.linkingScore,
      scoredAt: pageScores.scoredAt,
    })
    .from(pageScores)
    .innerJoin(pages, eq(pageScores.pageId, pages.id))
    .orderBy(asc(pageScores.totalScore));

  return NextResponse.json(results);
}
