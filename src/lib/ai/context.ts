import { db } from '@/db';
import { knowledgeBase } from '@/db/schema';

let cachedSystemPrompt: string | null = null;

export function invalidateContextCache(): void {
  cachedSystemPrompt = null;
}

export async function getSystemPrompt(): Promise<string> {
  if (cachedSystemPrompt) return cachedSystemPrompt;

  const rows = await db.select().from(knowledgeBase).limit(1);

  if (rows.length === 0) {
    // Default prompt when knowledge base is empty
    return `You are an SEO content assistant. ${'\n'}Respond in Dutch (nl_NL).`;
  }

  const kb = rows[0];
  const coreTopics = JSON.parse(kb.coreTopics) as string[];
  const mainKeywords = JSON.parse(kb.mainKeywords) as string[];
  const competitors = JSON.parse(kb.competitors) as string[];

  cachedSystemPrompt = `You are an SEO content assistant for the following company.

Company description: ${kb.companyDescription}

Brand tone: ${kb.tone}

Target audience: ${kb.targetAudience}

Core topics: ${coreTopics.join(', ')}

Priority keywords: ${mainKeywords.join(', ')}

Competitor domains (for reference): ${competitors.join(', ')}

Always write content that matches the brand tone described above. Focus on the target audience.
Respond in ${kb.language === 'nl_NL' ? 'Dutch (nl_NL)' : kb.language}.`;

  return cachedSystemPrompt;
}
