import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { articleDrafts } from '@/db/schema';
import { checkGuardrail, logUsage, TokenLimitError } from '@/lib/ai/guardrail';
import { getSystemPrompt } from '@/lib/ai/context';
import { generateFullArticle } from '@/lib/ai/structured';
import { scoreMeta } from '@/lib/scoring/meta';
import { scoreStructure } from '@/lib/scoring/structure';
import { getDefaultProvider } from '@/connectors/ai/providers';
import type { ArticleConcept } from '@/lib/ai/structured';

export async function POST(request: NextRequest) {
  const body = await request.json() as { concept: ArticleConcept };
  const { concept } = body;

  if (!concept?.keyword || !concept?.seoTitle) {
    return NextResponse.json({ error: 'concept is required' }, { status: 400 });
  }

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

  const result = await generateFullArticle(systemPrompt, concept, provider);

  await logUsage({ operation: 'generate', provider }, result.usage);

  // Self-verify: run scoring checks on AI output before showing user
  const metaScore = scoreMeta({
    focusKeyword: result.object.focusKeyword,
    metaDescription: result.object.metaDescription,
    seoTitle: result.object.seoTitle,
  });

  const structureScore = scoreStructure({
    contentHtml: result.object.contentHtml,
    focusKeyword: result.object.focusKeyword,
  });

  // Store in article_drafts
  const now = Date.now();
  const inserted = await db
    .insert(articleDrafts)
    .values({
      mode: 'generate',
      title: result.object.seoTitle,
      content: result.object.contentHtml,
      focusKeyword: result.object.focusKeyword,
      metaDescription: result.object.metaDescription,
      seoTitle: result.object.seoTitle,
      canonical: result.object.canonical,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: articleDrafts.id });

  return NextResponse.json({
    draftId: inserted[0].id,
    article: result.object,
    scores: { meta: metaScore, structure: structureScore },
  });
}
