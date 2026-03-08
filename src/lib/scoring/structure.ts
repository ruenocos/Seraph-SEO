export interface StructureScoreInput {
  contentHtml: string;
  focusKeyword: string | undefined | null;
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(w => w.length > 0).length;
}

function extractH1s(html: string): string[] {
  const matches = html.match(/<h1[^>]*>(.*?)<\/h1>/gi) ?? [];
  return matches.map(m => m.replace(/<[^>]+>/g, '').trim());
}

function countH2s(html: string): number {
  return (html.match(/<h2[^>]*>/gi) ?? []).length;
}

export function scoreStructure(input: StructureScoreInput): number {
  let score = 0;
  const plainText = stripHtml(input.contentHtml);
  const wordCount = countWords(plainText);

  // Word count
  if (wordCount >= 300) score += 5;
  if (wordCount >= 600) score += 5; // additional 5 for 600+

  // H1 count — exactly one
  const h1s = extractH1s(input.contentHtml);
  if (h1s.length === 1) score += 4;

  // H2 count — at least 2
  if (countH2s(input.contentHtml) >= 2) score += 4;

  // Focus keyword in H1
  if (input.focusKeyword && h1s.length > 0) {
    const kwLower = input.focusKeyword.toLowerCase();
    if (h1s[0].toLowerCase().includes(kwLower)) score += 2;
  }

  return Math.min(score, 20);
}
