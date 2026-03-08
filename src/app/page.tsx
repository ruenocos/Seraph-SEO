import Link from 'next/link';
import { db } from '@/db';
import { tokenUsage } from '@/db/schema';
import { sql } from 'drizzle-orm';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ConnectorBadge } from '@/components/connector-badge';
import type { ConnectorStatus } from '@/connectors/registry';

// Import connectors to trigger self-registration
import '@/connectors/wordpress/index';
import '@/connectors/gsc/index';
import '@/connectors/ai/index';
import { connectorRegistry } from '@/connectors/registry';

async function getConnectorStatuses(): Promise<Record<string, ConnectorStatus>> {
  const results: Record<string, ConnectorStatus> = {};
  for (const [name, connector] of Object.entries(connectorRegistry)) {
    results[name] = await connector.getStatus();
  }
  return results;
}

async function getTokenUsageToday() {
  const result = await db
    .select({
      tokensUsed: sql<number>`COALESCE(SUM(${tokenUsage.tokensUsed}), 0)`,
      estimatedCostEur: sql<number>`COALESCE(SUM(${tokenUsage.estimatedCostEur}), 0)`,
      callCount: sql<number>`COUNT(*)`,
    })
    .from(tokenUsage)
    .where(sql`date(${tokenUsage.createdAt} / 1000, 'unixepoch') = date('now')`);

  const dailyLimit = parseInt(process.env.DAILY_TOKEN_LIMIT ?? '100000');
  const tokensUsed = result[0]?.tokensUsed ?? 0;

  return {
    tokensUsed,
    estimatedCostEur: result[0]?.estimatedCostEur ?? 0,
    callCount: result[0]?.callCount ?? 0,
    dailyLimit,
    percentUsed: Math.min(100, Math.round((tokensUsed / dailyLimit) * 100)),
  };
}

function isConnectorStatus(value: string | undefined): value is ConnectorStatus {
  return value === 'ok' || value === 'error' || value === 'unconfigured';
}

function resolveStatus(value: string | undefined): ConnectorStatus {
  return isConnectorStatus(value) ? value : 'unconfigured';
}

const modeCards = [
  {
    href: '/audit',
    title: 'Audit',
    description:
      'Score all published pages across 5 SEO dimensions: GSC performance, meta, structure, technical, and linking.',
  },
  {
    href: '/generate',
    title: 'Generate',
    description:
      'Create a new SEO article from a keyword — concept, outline, full draft, and Yoast metadata in one flow.',
  },
  {
    href: '/refine',
    title: 'Refine',
    description:
      'Paste a coworker draft and let Seraph rewrite, restructure, and optimise it for your target keyword.',
  },
];

export default async function DashboardPage() {
  const [statuses, usage] = await Promise.all([
    getConnectorStatuses(),
    getTokenUsageToday(),
  ]);

  const connectorRows = [
    {
      key: 'wordpress',
      label: 'WordPress',
      description: 'REST API — posts, ACF, Yoast meta',
    },
    {
      key: 'gsc',
      label: 'Google Search Console',
      description: 'Clicks, impressions, CTR, position',
    },
    {
      key: 'ai',
      label: 'AI (Claude / OpenAI)',
      description: 'Content generation and recommendations',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Seraph SEO — De Saak content manager
        </p>
      </div>

      {/* Row 1: Connector status */}
      <div>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-gray-400">
          Connectors
        </h2>
        <div className="grid grid-cols-3 gap-4">
          {connectorRows.map(({ key, label, description }) => (
            <Card key={key}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{label}</CardTitle>
                  <ConnectorBadge status={resolveStatus(statuses[key])} />
                </div>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>

      {/* Row 2: Token usage */}
      <div>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-gray-400">
          Token Usage
        </h2>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today&apos;s AI Usage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-2xl font-semibold text-gray-900">
                  {usage.tokensUsed.toLocaleString('nl-NL')}
                  <span className="ml-1 text-sm font-normal text-gray-500">
                    / {usage.dailyLimit.toLocaleString('nl-NL')} tokens
                  </span>
                </p>
                <p className="mt-0.5 text-sm text-gray-500">
                  {usage.callCount} AI {usage.callCount === 1 ? 'call' : 'calls'} &mdash; est.{' '}
                  &euro;{usage.estimatedCostEur.toFixed(4)}
                </p>
              </div>
              <span
                className={`text-sm font-medium ${
                  usage.percentUsed >= 90
                    ? 'text-red-700'
                    : usage.percentUsed >= 70
                    ? 'text-amber-700'
                    : 'text-green-700'
                }`}
              >
                {usage.percentUsed}%
              </span>
            </div>
            {/* Progress bar */}
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-2 rounded-full transition-all ${
                  usage.percentUsed >= 90
                    ? 'bg-red-500'
                    : usage.percentUsed >= 70
                    ? 'bg-amber-400'
                    : 'bg-green-500'
                }`}
                style={{ width: `${usage.percentUsed}%` }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Mode quick nav */}
      <div>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-gray-400">
          Modes
        </h2>
        <div className="grid grid-cols-3 gap-4">
          {modeCards.map(({ href, title, description }) => (
            <Card key={href}>
              <CardHeader>
                <CardTitle className="text-base">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href={href}
                  className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-2.5 text-[0.8rem] font-medium h-7 hover:bg-muted hover:text-foreground transition-colors"
                >
                  Go to {title}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
