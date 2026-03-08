import { NextRequest, NextResponse } from 'next/server';
import { checkGuardrail, logUsage, TokenLimitError } from '@/lib/ai/guardrail';
import { getSystemPrompt } from '@/lib/ai/context';
import { generateArticleConcept } from '@/lib/ai/structured';
import { getDefaultProvider } from '@/connectors/ai/providers';

export async function POST(request: NextRequest) {
  const body = await request.json() as { topic: string; keyword?: string };
  const { topic, keyword } = body;

  if (!topic || topic.trim().length === 0) {
    return NextResponse.json({ error: 'topic is required' }, { status: 400 });
  }

  // Check token guardrail before calling AI
  try {
    await checkGuardrail();
  } catch (err) {
    if (err instanceof TokenLimitError) {
      return NextResponse.json({ error: err.message }, { status: 429 });
    }
    throw err;
  }

  // Attempt GSC research to check if topic is already covered and find related queries
  let gscContext = 'No GSC data available — GSC may not be connected.';
  try {
    const { getSitePerformance } = await import('@/connectors/gsc/client');
    const siteData = await getSitePerformance(90);

    // Find queries related to the topic
    const relatedQueries = siteData.topQueries
      .filter(q => q.query.toLowerCase().includes(topic.toLowerCase()) ||
                   topic.toLowerCase().split(' ').some((word: string) => q.query.toLowerCase().includes(word)))
      .slice(0, 10);

    if (relatedQueries.length > 0) {
      gscContext = `Related queries already getting impressions on this site:\n` +
        relatedQueries.map(q => `- "${q.query}" (${q.impressions} impressions, ${q.clicks} clicks)`).join('\n');
    } else {
      gscContext = `No existing GSC data for topic "${topic}" — this appears to be new territory.`;
    }
  } catch {
    // GSC not configured — continue without it
  }

  const systemPrompt = await getSystemPrompt();
  const provider = getDefaultProvider();

  const result = await generateArticleConcept(
    systemPrompt,
    topic,
    gscContext + (keyword ? `\n\nPreferred keyword: ${keyword}` : ''),
    provider
  );

  await logUsage({ operation: 'concept', provider }, result.usage);

  return NextResponse.json({
    concept: result.object,
    gscContext,
  });
}
