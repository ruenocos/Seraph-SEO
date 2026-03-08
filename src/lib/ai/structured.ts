import { generateObject, generateText } from 'ai';
import { z } from 'zod';
import { getLanguageModel } from '@/connectors/ai/providers';
import type { Provider } from '@/connectors/ai/providers';

// ── Schemas ─────────────────────────────────────────────────────────────────

export const ArticleConceptSchema = z.object({
  keyword: z.string().describe('The primary target keyword for the article'),
  seoTitle: z.string().describe('SEO title for the article (50-60 chars)'),
  outline: z.array(z.string()).describe('H2 and H3 headings for the article structure'),
  metaDescription: z.string().describe('Meta description (120-160 chars)'),
});
export type ArticleConcept = z.infer<typeof ArticleConceptSchema>;

export const ArticleOutputSchema = z.object({
  contentHtml: z.string().describe('Full article content as HTML with H1, H2, H3 tags'),
  focusKeyword: z.string(),
  seoTitle: z.string(),
  metaDescription: z.string(),
  canonical: z.string().describe('Suggested canonical URL path (e.g. /blog/article-slug)'),
});
export type ArticleOutput = z.infer<typeof ArticleOutputSchema>;

export const RefinedArticleSchema = z.object({
  contentHtml: z.string().describe('Refined article content as HTML'),
  focusKeyword: z.string(),
  seoTitle: z.string(),
  metaDescription: z.string(),
  canonical: z.string(),
});
export type RefinedArticle = z.infer<typeof RefinedArticleSchema>;

export const AuditRecommendationsSchema = z.object({
  recommendations: z.array(z.object({
    dimension: z.enum(['gsc', 'meta', 'structure', 'technical', 'linking']),
    priority: z.enum(['high', 'medium', 'low']),
    issue: z.string().describe('What is wrong'),
    fix: z.string().describe('Specific actionable fix, including copy suggestions where applicable'),
  })),
});
export type AuditRecommendations = z.infer<typeof AuditRecommendationsSchema>;

// ── Generators ───────────────────────────────────────────────────────────────

export async function generateArticleConcept(
  systemPrompt: string,
  topic: string,
  gscContext: string,
  provider?: Provider
): Promise<{ object: ArticleConcept; usage: { promptTokens: number; completionTokens: number } }> {
  const result = await generateObject({
    model: getLanguageModel(provider),
    schema: ArticleConceptSchema,
    system: systemPrompt,
    prompt: `Generate an SEO article concept for this topic: "${topic}"\n\nGSC data context:\n${gscContext}\n\nProvide a keyword, SEO title, outline (H2/H3 headings), and meta description. Respond in Dutch.`,
  });

  return {
    object: result.object,
    usage: { promptTokens: result.usage.inputTokens ?? 0, completionTokens: result.usage.outputTokens ?? 0 },
  };
}

export async function generateFullArticle(
  systemPrompt: string,
  concept: ArticleConcept,
  provider?: Provider
): Promise<{ object: ArticleOutput; usage: { promptTokens: number; completionTokens: number } }> {
  const model = getLanguageModel(provider);
  const outlineText = concept.outline.join('\n');

  // Generate the article body as freeform HTML
  const bodyResult = await generateText({
    model,
    system: systemPrompt,
    prompt: `Write a complete Dutch SEO article with this structure:
Title: ${concept.seoTitle}
Target keyword: ${concept.keyword}
Meta description: ${concept.metaDescription}

Outline:
${outlineText}

Requirements:
- Start with an H1 containing the target keyword
- Use H2 and H3 as outlined above
- Include the target keyword in the first paragraph
- Minimum 600 words
- Return valid HTML (use <h1>, <h2>, <h3>, <p>, <ul>, <li> tags)
- Write in professional Dutch (nl_NL)`,
  });

  // Generate structured Yoast fields
  const fieldsResult = await generateObject({
    model,
    schema: ArticleOutputSchema,
    system: systemPrompt,
    prompt: `Based on this article:

${bodyResult.text.slice(0, 500)}...

Generate the SEO fields. Focus keyword: "${concept.keyword}". The contentHtml should be the complete article HTML.

Full article HTML:
${bodyResult.text}`,
  });

  const totalPromptTokens = (bodyResult.usage?.inputTokens ?? 0) + (fieldsResult.usage.inputTokens ?? 0);
  const totalCompletionTokens = (bodyResult.usage?.outputTokens ?? 0) + (fieldsResult.usage.outputTokens ?? 0);

  return {
    object: { ...fieldsResult.object, contentHtml: bodyResult.text },
    usage: { promptTokens: totalPromptTokens, completionTokens: totalCompletionTokens },
  };
}

export async function generateRefinedArticle(
  systemPrompt: string,
  rawText: string,
  targetKeyword: string,
  contextNotes: string,
  provider?: Provider
): Promise<{ object: RefinedArticle; usage: { promptTokens: number; completionTokens: number } }> {
  const result = await generateObject({
    model: getLanguageModel(provider),
    schema: RefinedArticleSchema,
    system: systemPrompt,
    prompt: `Refine and restructure this raw article draft into publish-ready Dutch content.

Raw draft:
${rawText}

Target keyword: ${targetKeyword || 'not specified'}
Context notes: ${contextNotes || 'none'}

Requirements:
- Correct H1/H2/H3 hierarchy (exactly one H1, at least two H2s)
- Include target keyword in H1 and first paragraph
- Minimum 300 words
- Generate SEO title (50-60 chars), meta description (120-160 chars)
- Suggest a canonical URL path
- Return content as valid HTML
- Write in professional Dutch (nl_NL)`,
  });

  return {
    object: result.object,
    usage: { promptTokens: result.usage.inputTokens ?? 0, completionTokens: result.usage.outputTokens ?? 0 },
  };
}

export async function generateAuditRecommendations(
  systemPrompt: string,
  pageTitle: string,
  pageUrl: string,
  scores: {
    gsc: number; meta: number; structure: number; technical: number; linking: number;
  },
  gscTopQueries: string,
  provider?: Provider
): Promise<{ object: AuditRecommendations; usage: { promptTokens: number; completionTokens: number } }> {
  const result = await generateObject({
    model: getLanguageModel(provider),
    schema: AuditRecommendationsSchema,
    system: systemPrompt,
    prompt: `Generate SEO improvement recommendations for this page.

Page: ${pageTitle}
URL: ${pageUrl}

Current scores (out of 20 each):
- GSC Performance: ${scores.gsc}/20
- Meta Completeness: ${scores.meta}/20
- Content Structure: ${scores.structure}/20
- Technical: ${scores.technical}/20
- Internal Linking: ${scores.linking}/20

GSC top queries: ${gscTopQueries || 'no data'}

Generate prioritized recommendations only for dimensions scoring below 15/20.
For meta issues, provide specific suggested copy (e.g. actual meta description text).
Respond in Dutch where copy suggestions are provided.`,
  });

  return {
    object: result.object,
    usage: { promptTokens: result.usage.inputTokens ?? 0, completionTokens: result.usage.outputTokens ?? 0 },
  };
}
