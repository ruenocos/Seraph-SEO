import { db } from '@/db';
import { tokenUsage } from '@/db/schema';
import { sql } from 'drizzle-orm';

export interface GuardrailOptions {
  operation: string;
  provider: string;
}

export class TokenLimitError extends Error {
  code = 'TOKEN_LIMIT_EXCEEDED' as const;
  used: number;
  limit: number;

  constructor(used: number, limit: number) {
    super(`Daily token limit exceeded: ${used.toLocaleString()} / ${limit.toLocaleString()} tokens used today`);
    this.used = used;
    this.limit = limit;
  }
}

async function getTodayTokenUsage(): Promise<number> {
  const result = await db
    .select({ total: sql<number>`COALESCE(SUM(${tokenUsage.tokensUsed}), 0)` })
    .from(tokenUsage)
    .where(sql`date(${tokenUsage.createdAt} / 1000, 'unixepoch') = date('now')`);
  return result[0]?.total ?? 0;
}

async function logTokenUsage(
  operation: string,
  tokensUsed: number,
  provider: string,
  estimatedCostEur: number
): Promise<void> {
  await db.insert(tokenUsage).values({
    operation,
    tokensUsed,
    estimatedCostEur,
    provider,
    createdAt: Date.now(),
  });
}

function estimateCostEur(
  promptTokens: number,
  completionTokens: number,
  provider: string
): number {
  // Approximate costs in EUR (as of 2025)
  if (provider === 'openai') {
    // GPT-4o: ~$0.005/1K input, ~$0.015/1K output → ~EUR 0.0046/0.0138
    return (promptTokens / 1000) * 0.0046 + (completionTokens / 1000) * 0.0138;
  }
  // Claude Sonnet: ~$0.003/1K input, ~$0.015/1K output → ~EUR 0.00276/0.01380
  return (promptTokens / 1000) * 0.00276 + (completionTokens / 1000) * 0.01380;
}

/**
 * Wraps an AI call with token budget enforcement and usage logging.
 * Throws TokenLimitError if the daily limit is exceeded.
 *
 * @example
 * const result = await withGuardrail(
 *   { operation: 'audit_recommend', provider: 'anthropic' },
 *   () => generateObject({ model, prompt, schema })
 * );
 * await logGuardrailUsage(result.usage, options);
 */
export async function checkGuardrail(): Promise<void> {
  const limit = parseInt(process.env.DAILY_TOKEN_LIMIT ?? '100000');
  const used = await getTodayTokenUsage();
  if (used >= limit) {
    throw new TokenLimitError(used, limit);
  }
}

export async function logUsage(
  options: GuardrailOptions,
  usage: { promptTokens: number; completionTokens: number } | { totalTokens: number }
): Promise<void> {
  let promptTokens = 0;
  let completionTokens = 0;

  if ('totalTokens' in usage) {
    promptTokens = Math.floor(usage.totalTokens * 0.7);
    completionTokens = usage.totalTokens - promptTokens;
  } else {
    promptTokens = usage.promptTokens;
    completionTokens = usage.completionTokens;
  }

  const totalTokens = promptTokens + completionTokens;
  const costEur = estimateCostEur(promptTokens, completionTokens, options.provider);

  await logTokenUsage(options.operation, totalTokens, options.provider, costEur);
}
