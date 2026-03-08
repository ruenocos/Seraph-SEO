export interface LinkingScoreInput {
  inboundLinkCount: number; // count of other published pages that link to this URL
}

export function scoreLinking(input: LinkingScoreInput): number {
  const count = input.inboundLinkCount;
  if (count === 0) return 0;
  if (count <= 2) return 5;
  if (count <= 5) return 10;
  if (count <= 10) return 15;
  return 20;
}
