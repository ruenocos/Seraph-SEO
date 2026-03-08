export interface TechnicalScoreInput {
  isIndexed: boolean;      // true if page appears in GSC with no coverage errors
  canonicalUrl: string | undefined | null;
  noindex: boolean;        // true if noindex is set
}

export function scoreTechnical(input: TechnicalScoreInput): number {
  let score = 0;

  if (input.isIndexed && !input.noindex) score += 8;
  if (input.canonicalUrl && input.canonicalUrl.trim().length > 0) score += 6;
  if (!input.noindex) score += 6;

  return Math.min(score, 20);
}
