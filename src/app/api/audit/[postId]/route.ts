import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { pages, pageScores, gscCache, aiRecommendations } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const pageId = parseInt(postId);

  const page = await db.select().from(pages).where(eq(pages.id, pageId)).limit(1);
  if (page.length === 0) {
    return NextResponse.json({ error: 'Page not found' }, { status: 404 });
  }

  const score = await db
    .select()
    .from(pageScores)
    .where(eq(pageScores.pageId, pageId))
    .limit(1);

  const gsc = await db
    .select()
    .from(gscCache)
    .where(eq(gscCache.pageId, pageId))
    .limit(1);

  const recs = await db
    .select()
    .from(aiRecommendations)
    .where(eq(aiRecommendations.pageId, pageId))
    .limit(1);

  return NextResponse.json({
    page: page[0],
    score: score[0] ?? null,
    gsc: gsc[0]
      ? {
          ...gsc[0],
          topQueries: JSON.parse(gsc[0].topQueries) as unknown[],
        }
      : null,
    recommendations: recs[0]
      ? {
          ...recs[0],
          recommendations: JSON.parse(recs[0].recommendations) as unknown[],
        }
      : null,
  });
}
