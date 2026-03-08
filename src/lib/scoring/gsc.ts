export interface GscScoreInput {
  clicks: number;
  impressions: number;
  ctr: number;
  avgPosition: number;
  siteAvgCtr: number; // site-wide average CTR for comparison
}

export function scoreGsc(input: GscScoreInput): number {
  let score = 0;

  // No data at all
  if (input.clicks === 0 && input.impressions === 0) {
    return 0;
  }

  // Has impressions
  if (input.impressions > 0) score += 5;

  // Has clicks
  if (input.clicks > 0) score += 5;

  // Average position
  if (input.avgPosition <= 10) score += 5;
  else if (input.avgPosition <= 20) score += 3;
  else if (input.avgPosition <= 50) score += 1;

  // CTR vs site average
  if (input.siteAvgCtr > 0 && input.ctr > input.siteAvgCtr) score += 5;

  return Math.min(score, 20);
}
