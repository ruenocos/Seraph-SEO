'use client';

import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ConnectorBadge } from '@/components/connector-badge';
import type { ConnectorStatus } from '@/connectors/registry';

interface KnowledgeBaseData {
  companyDescription: string;
  tone: string;
  targetAudience: string;
  coreTopics: string[];
  mainKeywords: string[];
  competitors: string[];
  language: string;
}

interface ConnectorStatuses {
  wordpress: ConnectorStatus;
  gsc: ConnectorStatus;
  ai: ConnectorStatus;
}

const defaultKb: KnowledgeBaseData = {
  companyDescription: '',
  tone: '',
  targetAudience: '',
  coreTopics: [],
  mainKeywords: [],
  competitors: [],
  language: 'nl_NL',
};

const connectorLabels: Record<string, string> = {
  wordpress: 'WordPress',
  gsc: 'Google Search Console',
  ai: 'AI (Claude / OpenAI)',
};

const connectorDescriptions: Record<string, string> = {
  wordpress: 'Read and write posts, pages, ACF types, and Yoast meta via REST API.',
  gsc: 'Fetch clicks, impressions, CTR, and position data per URL.',
  ai: 'Generate and refine content using Claude (default) or OpenAI.',
};

function isConnectorStatus(value: string): value is ConnectorStatus {
  return value === 'ok' || value === 'error' || value === 'unconfigured';
}

export default function SettingsPage() {
  const [kb, setKb] = useState<KnowledgeBaseData>(defaultKb);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [connectors, setConnectors] = useState<ConnectorStatuses>({
    wordpress: 'unconfigured',
    gsc: 'unconfigured',
    ai: 'unconfigured',
  });
  const [testingConnector, setTestingConnector] = useState<string | null>(null);

  useEffect(() => {
    // Load knowledge base
    fetch('/api/settings/knowledge-base')
      .then((r) => r.json())
      .then((data: KnowledgeBaseData) => setKb(data))
      .catch(() => {/* keep defaults */});

    // Load connector statuses
    fetchConnectorStatuses();
  }, []);

  function fetchConnectorStatuses() {
    fetch('/api/settings/connectors')
      .then((r) => r.json())
      .then((data: Record<string, string>) => {
        setConnectors({
          wordpress: isConnectorStatus(data.wordpress ?? '') ? (data.wordpress as ConnectorStatus) : 'unconfigured',
          gsc: isConnectorStatus(data.gsc ?? '') ? (data.gsc as ConnectorStatus) : 'unconfigured',
          ai: isConnectorStatus(data.ai ?? '') ? (data.ai as ConnectorStatus) : 'unconfigured',
        });
      })
      .catch(() => {/* keep current */});
  }

  async function handleSave() {
    setSaveStatus('saving');
    try {
      const response = await fetch('/api/settings/knowledge-base', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(kb),
      });
      if (!response.ok) throw new Error('Save failed');
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch {
      setSaveStatus('error');
      setTimeout(() => setSaveStatus('idle'), 4000);
    }
  }

  async function handleTestConnector(name: string) {
    setTestingConnector(name);
    try {
      const response = await fetch('/api/settings/connectors');
      const data = (await response.json()) as Record<string, string>;
      setConnectors({
        wordpress: isConnectorStatus(data.wordpress ?? '') ? (data.wordpress as ConnectorStatus) : 'unconfigured',
        gsc: isConnectorStatus(data.gsc ?? '') ? (data.gsc as ConnectorStatus) : 'unconfigured',
        ai: isConnectorStatus(data.ai ?? '') ? (data.ai as ConnectorStatus) : 'unconfigured',
      });
    } catch {
      /* keep current */
    } finally {
      setTestingConnector(null);
    }
  }

  function splitCsv(value: string): string[] {
    return value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const connectorKeys = ['wordpress', 'gsc', 'ai'] as const;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Configure the knowledge base and connector integrations.
        </p>
      </div>

      {/* Knowledge Base */}
      <Card>
        <CardHeader>
          <CardTitle>Knowledge Base</CardTitle>
          <CardDescription>
            Context used by the AI for all Generate, Refine, and Audit recommendation operations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="companyDescription">
              Company Description
            </label>
            <Textarea
              id="companyDescription"
              rows={3}
              value={kb.companyDescription}
              onChange={(e) => setKb((prev) => ({ ...prev, companyDescription: e.target.value }))}
              placeholder="Describe the company, its services, and what makes it unique."
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="tone">
              Brand Tone
            </label>
            <Input
              id="tone"
              value={kb.tone}
              onChange={(e) => setKb((prev) => ({ ...prev, tone: e.target.value }))}
              placeholder="professioneel maar toegankelijk"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="targetAudience">
              Target Audience
            </label>
            <Textarea
              id="targetAudience"
              rows={2}
              value={kb.targetAudience}
              onChange={(e) => setKb((prev) => ({ ...prev, targetAudience: e.target.value }))}
              placeholder="Describe the primary target audience for content."
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="coreTopics">
              Core Topics{' '}
              <span className="font-normal text-gray-400">(comma-separated)</span>
            </label>
            <Textarea
              id="coreTopics"
              rows={2}
              value={kb.coreTopics.join(', ')}
              onChange={(e) =>
                setKb((prev) => ({ ...prev, coreTopics: splitCsv(e.target.value) }))
              }
              placeholder="bedrijfsadvies, ondernemen, mkb"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="mainKeywords">
              Main Keywords{' '}
              <span className="font-normal text-gray-400">(comma-separated)</span>
            </label>
            <Textarea
              id="mainKeywords"
              rows={2}
              value={kb.mainKeywords.join(', ')}
              onChange={(e) =>
                setKb((prev) => ({ ...prev, mainKeywords: splitCsv(e.target.value) }))
              }
              placeholder="bedrijfsadvies amsterdam, ondernemen tips"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="competitors">
              Competitors{' '}
              <span className="font-normal text-gray-400">(comma-separated domains)</span>
            </label>
            <Input
              id="competitors"
              value={kb.competitors.join(', ')}
              onChange={(e) =>
                setKb((prev) => ({ ...prev, competitors: splitCsv(e.target.value) }))
              }
              placeholder="competitor1.nl, competitor2.nl"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-700" htmlFor="language">
              Content Language
            </label>
            <Select
              value={kb.language}
              onValueChange={(value) => setKb((prev) => ({ ...prev, language: value ?? prev.language }))}
            >
              <SelectTrigger id="language" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nl_NL">Dutch (nl_NL)</SelectItem>
                <SelectItem value="en_US">English (en_US)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button onClick={handleSave} disabled={saveStatus === 'saving'}>
              {saveStatus === 'saving' ? 'Saving…' : 'Save Knowledge Base'}
            </Button>
            {saveStatus === 'saved' && (
              <span className="text-sm text-green-700">Saved successfully.</span>
            )}
            {saveStatus === 'error' && (
              <span className="text-sm text-red-700">
                Save failed — check the server logs.
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Connectors */}
      <Card>
        <CardHeader>
          <CardTitle>Connectors</CardTitle>
          <CardDescription>
            Integration health for external services. Configure credentials in{' '}
            <code className="rounded bg-gray-100 px-1 text-xs">.env.local</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Connector</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {connectorKeys.map((key) => (
                <TableRow key={key}>
                  <TableCell className="font-medium">{connectorLabels[key]}</TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {connectorDescriptions[key]}
                  </TableCell>
                  <TableCell>
                    <ConnectorBadge status={connectors[key]} />
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={testingConnector === key}
                      onClick={() => handleTestConnector(key)}
                    >
                      {testingConnector === key ? 'Testing…' : 'Test'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <p className="mt-4 text-sm text-gray-500">
            To connect Google Search Console, visit{' '}
            <a
              href="/api/gsc/auth"
              className="font-medium text-gray-900 underline underline-offset-2"
            >
              /api/gsc/auth
            </a>{' '}
            to start the OAuth flow.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
