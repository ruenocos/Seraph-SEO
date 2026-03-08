'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScoreChip } from '@/components/score-chip';

interface AuditRow {
  pageId: number;
  wpPostId: number;
  url: string;
  title: string;
  postType: string;
  totalScore: number;
  gscScore: number;
  metaScore: number;
  structureScore: number;
  technicalScore: number;
  linkingScore: number;
  scoredAt: number;
}

interface AuditJob {
  status: string;
  triggeredAt?: number;
  completedAt?: number;
  error?: string;
}

type SortKey = keyof Pick<
  AuditRow,
  'totalScore' | 'gscScore' | 'metaScore' | 'structureScore' | 'technicalScore' | 'linkingScore'
>;

type SortDir = 'asc' | 'desc';

export default function AuditPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('totalScore');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [postTypeFilter, setPostTypeFilter] = useState<string>('all');
  const [minScore, setMinScore] = useState<string>('');
  const [maxScore, setMaxScore] = useState<string>('');

  const fetchRows = useCallback(async () => {
    try {
      const res = await fetch('/api/audit');
      if (!res.ok) throw new Error('Failed to load audit data');
      const data = (await res.json()) as AuditRow[];
      setRows(data);
    } catch {
      // keep existing rows on refresh failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRows();
  }, [fetchRows]);

  const pollJobStatus = useCallback(async () => {
    const res = await fetch('/api/audit?progress');
    if (!res.ok) return;
    const job = (await res.json()) as AuditJob;
    if (job.status === 'completed' || job.status === 'failed' || job.status === 'none') {
      setSyncing(false);
      await fetchRows();
    } else {
      setTimeout(() => void pollJobStatus(), 3000);
    }
  }, [fetchRows]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/audit', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to queue audit');
      setTimeout(() => void pollJobStatus(), 3000);
    } catch {
      setSyncing(false);
    }
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const postTypes = Array.from(new Set(rows.map((r) => r.postType)));

  const filtered = rows.filter((r) => {
    if (postTypeFilter !== 'all' && r.postType !== postTypeFilter) return false;
    if (minScore !== '' && r.totalScore < parseInt(minScore)) return false;
    if (maxScore !== '' && r.totalScore > parseInt(maxScore)) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const diff = a[sortKey] - b[sortKey];
    return sortDir === 'asc' ? diff : -diff;
  });

  const clearFilters = () => {
    setPostTypeFilter('all');
    setMinScore('');
    setMaxScore('');
  };

  const SortHeader = ({
    col,
    label,
  }: {
    col: SortKey;
    label: string;
  }) => (
    <TableHead
      className="cursor-pointer select-none whitespace-nowrap"
      onClick={() => handleSort(col)}
    >
      <span className="flex items-center gap-1">
        {label}
        {sortKey === col ? (
          <span className="text-gray-400">{sortDir === 'asc' ? '↑' : '↓'}</span>
        ) : (
          <span className="text-gray-200">↕</span>
        )}
      </span>
    </TableHead>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Audit</h1>
          <p className="mt-1 text-sm text-gray-500">
            Pages sorted by SEO score — worst first
          </p>
        </div>
        <Button onClick={() => void handleSync()} disabled={syncing}>
          {syncing ? (
            <span className="flex items-center gap-2">
              <svg
                className="h-4 w-4 animate-spin"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              Syncing pages...
            </span>
          ) : (
            'Re-sync'
          )}
        </Button>
      </div>

      {/* Filter bar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Select value={postTypeFilter} onValueChange={(v) => setPostTypeFilter(v ?? '')}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Post type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            {postTypes.map((pt) => (
              <SelectItem key={pt} value={pt}>
                {pt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="number"
            placeholder="Min score"
            value={minScore}
            onChange={(e) => setMinScore(e.target.value)}
            className="w-28"
            min={0}
            max={100}
          />
          <span className="text-sm text-gray-400">–</span>
          <Input
            type="number"
            placeholder="Max score"
            value={maxScore}
            onChange={(e) => setMaxScore(e.target.value)}
            className="w-28"
            min={0}
            max={100}
          />
        </div>

        {(postTypeFilter !== 'all' || minScore !== '' || maxScore !== '') && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}

        <span className="ml-auto text-sm text-gray-400">
          {sorted.length} page{sorted.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Table or empty state */}
      {loading ? (
        <div className="py-16 text-center text-sm text-gray-400">Loading audit data...</div>
      ) : sorted.length === 0 && rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-200 py-20 text-center">
          <p className="text-sm text-gray-500">No pages scored yet.</p>
          <p className="mt-1 text-xs text-gray-400">
            Run an audit to score all published pages.
          </p>
          <Button className="mt-4" onClick={() => void handleSync()} disabled={syncing}>
            Run Audit
          </Button>
        </div>
      ) : sorted.length === 0 ? (
        <div className="py-16 text-center text-sm text-gray-400">
          No pages match the current filters.
        </div>
      ) : (
        <div className="rounded-lg border border-gray-200 bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[300px]">Title</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Type</TableHead>
                <SortHeader col="totalScore" label="Total" />
                <SortHeader col="gscScore" label="GSC" />
                <SortHeader col="metaScore" label="Meta" />
                <SortHeader col="structureScore" label="Structure" />
                <SortHeader col="technicalScore" label="Technical" />
                <SortHeader col="linkingScore" label="Linking" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((row) => (
                <TableRow key={row.pageId} className="hover:bg-gray-50">
                  <TableCell className="font-medium">
                    <Link
                      href={`/audit/${row.pageId}`}
                      className="text-blue-600 hover:underline"
                    >
                      {row.title || '(no title)'}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-xs text-gray-500">
                    <span title={row.url}>{row.url}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="text-xs">
                      {row.postType}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <ScoreChip score={row.totalScore} max={100} label="Total score" />
                  </TableCell>
                  <TableCell>
                    <ScoreChip score={row.gscScore} max={20} label="GSC score" size="sm" />
                  </TableCell>
                  <TableCell>
                    <ScoreChip score={row.metaScore} max={20} label="Meta score" size="sm" />
                  </TableCell>
                  <TableCell>
                    <ScoreChip score={row.structureScore} max={20} label="Structure score" size="sm" />
                  </TableCell>
                  <TableCell>
                    <ScoreChip score={row.technicalScore} max={20} label="Technical score" size="sm" />
                  </TableCell>
                  <TableCell>
                    <ScoreChip score={row.linkingScore} max={20} label="Linking score" size="sm" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
