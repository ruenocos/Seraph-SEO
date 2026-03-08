import { NextResponse } from 'next/server';
import { db } from '@/db';
import { tokenUsage } from '@/db/schema';
import { sql, desc } from 'drizzle-orm';

export async function GET() {
  // Today's usage
  const todayResult = await db
    .select({
      tokensUsed: sql<number>`COALESCE(SUM(${tokenUsage.tokensUsed}), 0)`,
      estimatedCostEur: sql<number>`COALESCE(SUM(${tokenUsage.estimatedCostEur}), 0)`,
      callCount: sql<number>`COUNT(*)`,
    })
    .from(tokenUsage)
    .where(sql`date(${tokenUsage.createdAt} / 1000, 'unixepoch') = date('now')`);

  // Last 30 days by day
  const historyResult = await db
    .select({
      date: sql<string>`date(${tokenUsage.createdAt} / 1000, 'unixepoch')`,
      tokensUsed: sql<number>`SUM(${tokenUsage.tokensUsed})`,
      estimatedCostEur: sql<number>`SUM(${tokenUsage.estimatedCostEur})`,
    })
    .from(tokenUsage)
    .where(sql`${tokenUsage.createdAt} > ${Date.now() - 30 * 24 * 60 * 60 * 1000}`)
    .groupBy(sql`date(${tokenUsage.createdAt} / 1000, 'unixepoch')`)
    .orderBy(desc(sql`date(${tokenUsage.createdAt} / 1000, 'unixepoch')`));

  const dailyLimit = parseInt(process.env.DAILY_TOKEN_LIMIT ?? '100000');

  return NextResponse.json({
    today: {
      tokensUsed: todayResult[0]?.tokensUsed ?? 0,
      estimatedCostEur: todayResult[0]?.estimatedCostEur ?? 0,
      callCount: todayResult[0]?.callCount ?? 0,
      dailyLimit,
      percentUsed: Math.round(((todayResult[0]?.tokensUsed ?? 0) / dailyLimit) * 100),
    },
    history: historyResult,
  });
}
