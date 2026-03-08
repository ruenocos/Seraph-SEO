import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { articleDrafts } from '@/db/schema';
import { checkGuardrail, logUsage, TokenLimitError } from '@/lib/ai/guardrail';
import { getSystemPrompt } from '@/lib/ai/context';
import { generateRefinedArticle } from '@/lib/ai/structured';
import { scoreMeta } from '@/lib/scoring/meta';
import { scoreStructure } from '@/lib/scoring/structure';
import { getDefaultProvider } from '@/connectors/ai/providers';

interface ChecklistResult {
  wordCount: number;
  hasH1: boolean;
  h2Count: number;
  keywordPresent: boolean;
  hasMeta: boolean;
}

function runChecklist(text: string, keyword?: string): ChecklistResult {
  // Strip HTML tags for plain text analysis
  const stripped = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = stripped.split(/\s+/).filter((w) => w.length > 0).length;

  // Detect headings — handle both Markdown (#) and HTML (<h1>)
  const hasH1 =
    /<h1[^>]*>/i.test(text) || /^#\s+.+/m.test(text);
  const h2Matches = text.match(/<h2[^>]*>/gi) ?? text.match(/^##\s+.+/gm) ?? [];
  const h2Count = h2Matches.length;

  const keywordPresent = keyword
    ? stripped.toLowerCase().includes(keyword.toLowerCase())
    : false;

  return { wordCount, hasH1, h2Count, keywordPresent, hasMeta: false }; // hasMeta always false — AI will fill
}

export async function POST(request: NextRequest) {
  const body = await request.json() as {
    rawText: string;
    targetKeyword?: string;
    contextNotes?: string;
    updatePostId?: number;
  };

  const { rawText, targetKeyword = '', contextNotes = '' } = body;

  if (!rawText || rawText.trim().length === 0) {
    return NextResponse.json({ error: 'rawText is required' }, { status: 400 });
  }

  // Run pre-AI checklist (pure data, no AI)
  const checklist = runChecklist(rawText, targetKeyword);

  // Check token guardrail
  try {
    await checkGuardrail();
  } catch (err) {
    if (err instanceof TokenLimitError) {
      return NextResponse.json(
        { error: err.message, checklist },
        { status: 429 }
      );
    }
    throw err;
  }

  const systemPrompt = await getSystemPrompt();
  const provider = getDefaultProvider();

  const result = await generateRefinedArticle(
    systemPrompt,
    rawText,
    targetKeyword,
    contextNotes,
    provider
  );

  await logUsage({ operation: 'refine', provider }, result.usage);

  // Self-verify: run scoring checks on AI output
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
      mode: 'refine',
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
    checklist,
    original: rawText,
    refined: result.object,
    scores: { meta: metaScore, structure: structureScore },
  });
}
