import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { pages, pageScores, gscCache, aiRecommendations } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { checkGuardrail, logUsage, TokenLimitError } from '@/lib/ai/guardrail';
import { getSystemPrompt } from '@/lib/ai/context';
import { generateAuditRecommendations } from '@/lib/ai/structured';
import { getDefaultProvider } from '@/connectors/ai/providers';

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  const { postId } = await params;
  const pageId = parseInt(postId);

  // Load page data
  const page = await db.select().from(pages).where(eq(pages.id, pageId)).limit(1);
  if (page.length === 0) {
    return NextResponse.json({ error: 'Page not found' }, { status: 404 });
  }

  const score = await db.select().from(pageScores).where(eq(pageScores.pageId, pageId)).limit(1);
  if (score.length === 0) {
    return NextResponse.json({ error: 'No scores found — run an audit first' }, { status: 400 });
  }

  const gsc = await db.select().from(gscCache).where(eq(gscCache.pageId, pageId)).limit(1);
  const topQueries = gsc[0] ? JSON.parse(gsc[0].topQueries) as Array<{ query: string }> : [];
  const topQueriesText = topQueries.map(q => q.query).slice(0, 5).join(', ');

  try {
    await checkGuardrail();
  } catch (err) {
    if (err instanceof TokenLimitError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    throw err;
  }

  const systemPrompt = await getSystemPrompt();
  const provider = getDefaultProvider();
  const s = score[0];

  const result = await generateAuditRecommendations(
    systemPrompt,
    page[0].title,
    page[0].url,
    {
      gsc: s.gscScore,
      meta: s.metaScore,
      structure: s.structureScore,
      technical: s.technicalScore,
      linking: s.linkingScore,
    },
    topQueriesText,
    provider
  );

  await logUsage({ operation: 'audit_recommend', provider }, result.usage);

  // Store in DB (upsert)
  const existing = await db
    .select()
    .from(aiRecommendations)
    .where(eq(aiRecommendations.pageId, pageId))
    .limit(1);

  const recData = {
    pageId,
    recommendations: JSON.stringify(result.object.recommendations),
    generatedAt: Date.now(),
  };

  if (existing.length > 0) {
    await db.update(aiRecommendations).set(recData).where(eq(aiRecommendations.pageId, pageId));
  } else {
    await db.insert(aiRecommendations).values(recData);
  }

  return NextResponse.json(result.object);
}
