import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { knowledgeBase } from '@/db/schema';
import { invalidateContextCache } from '@/lib/ai/context';

export async function GET() {
  const rows = await db.select().from(knowledgeBase).limit(1);

  if (rows.length === 0) {
    return NextResponse.json({
      companyDescription: '',
      tone: '',
      targetAudience: '',
      coreTopics: [] as string[],
      mainKeywords: [] as string[],
      competitors: [] as string[],
      language: 'nl_NL',
    });
  }

  const kb = rows[0];
  return NextResponse.json({
    ...kb,
    coreTopics: JSON.parse(kb.coreTopics) as string[],
    mainKeywords: JSON.parse(kb.mainKeywords) as string[],
    competitors: JSON.parse(kb.competitors) as string[],
  });
}

interface KnowledgeBaseBody {
  companyDescription?: string;
  tone?: string;
  targetAudience?: string;
  coreTopics?: string[];
  mainKeywords?: string[];
  competitors?: string[];
  language?: string;
}

export async function PUT(request: NextRequest) {
  const body = (await request.json()) as KnowledgeBaseBody;

  const now = Date.now();
  const existing = await db.select().from(knowledgeBase).limit(1);

  const values = {
    companyDescription: body.companyDescription ?? '',
    tone: body.tone ?? '',
    targetAudience: body.targetAudience ?? '',
    coreTopics: JSON.stringify(body.coreTopics ?? []),
    mainKeywords: JSON.stringify(body.mainKeywords ?? []),
    competitors: JSON.stringify(body.competitors ?? []),
    language: body.language ?? 'nl_NL',
    updatedAt: now,
  };

  if (existing.length > 0) {
    await db.update(knowledgeBase).set(values);
  } else {
    await db.insert(knowledgeBase).values(values);
  }

  invalidateContextCache();

  return NextResponse.json({ success: true });
}
