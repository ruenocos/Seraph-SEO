import { NextResponse } from 'next/server';
// Import all connectors to trigger self-registration
import '@/connectors/wordpress/index';
import '@/connectors/gsc/index';
import '@/connectors/ai/index';
import { connectorRegistry } from '@/connectors/registry';

export async function GET() {
  const results: Record<string, string> = {};

  for (const [name, connector] of Object.entries(connectorRegistry)) {
    results[name] = await connector.getStatus();
  }

  return NextResponse.json(results);
}
