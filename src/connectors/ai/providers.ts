import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';

export type Provider = 'anthropic' | 'openai';

export function getDefaultProvider(): Provider {
  const p = process.env.DEFAULT_AI_PROVIDER;
  if (p === 'openai') return 'openai';
  return 'anthropic';
}

export function getLanguageModel(provider?: Provider) {
  const p = provider ?? getDefaultProvider();
  if (p === 'openai') {
    return openai('gpt-4o');
  }
  return anthropic('claude-sonnet-4-5');
}
