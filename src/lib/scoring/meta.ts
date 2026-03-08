export interface MetaScoreInput {
  focusKeyword: string | undefined | null;
  metaDescription: string | undefined | null;
  seoTitle: string | undefined | null;
}

export function scoreMeta(input: MetaScoreInput): number {
  let score = 0;

  if (input.focusKeyword && input.focusKeyword.trim().length > 0) score += 7;

  if (input.metaDescription && input.metaDescription.trim().length > 0) {
    score += 7;
    if (input.metaDescription.trim().length >= 120) score += 3;
  }

  if (input.seoTitle && input.seoTitle.trim().length > 0) score += 3;

  return Math.min(score, 20);
}
