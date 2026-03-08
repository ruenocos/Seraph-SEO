'use client';

import { useState, useEffect } from 'react';
import { use } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScoreChip } from '@/components/score-chip';

interface PageData {
  id: number;
  wpPostId: number;
  url: string;
  title: string;
  postType: string;
  postStatus: string;
  lastSyncedAt: number;
}

interface ScoreData {
  id: number;
  pageId: number;
  totalScore: number;
  gscScore: number;
  metaScore: number;
  structureScore: number;
  technicalScore: number;
  linkingScore: number;
  scoredAt: number;
}

interface GscData {
  id: number;
  pageId: number;
  clicks: number;
  impressions: number;
  ctr: number;
  avgPosition: number;
  topQueries: unknown[];
  cachedAt: number;
}

interface Recommendation {
  dimension: 'gsc' | 'meta' | 'structure' | 'technical' | 'linking';
  priority: 'high' | 'medium' | 'low';
  issue: string;
  fix: string;
}

interface RecommendationsData {
  id: number;
  pageId: number;
  recommendations: Recommendation[];
  generatedAt: number;
}

interface DrillDownData {
  page: PageData;
  score: ScoreData | null;
  gsc: GscData | null;
  recommendations: RecommendationsData | null;
}

interface RecommendResult {
  recommendations: Recommendation[];
}

function gscDescription(score: number): string {
  if (score === 0) return 'No GSC data — page not found in Search Console';
  if (score < 8) return 'Low clicks/impressions in last 90 days';
  return 'Good GSC performance';
}

function metaDescription(score: number): string {
  if (score < 8) return 'Missing focus keyword or meta description';
  return 'Meta fields complete';
}

function structureDescription(score: number): string {
  if (score < 8) return 'Content structure issues — check H1/H2 usage and word count';
  return 'Good content structure';
}

function technicalDescription(score: number): string {
  if (score < 8) return 'Technical issues — check indexing and canonical URL';
  return 'No technical issues';
}

function linkingDescription(score: number): string {
  if (score === 0) return 'No other pages link to this page';
  if (score < 8) return 'Few internal links to this page';
  return 'Well linked internally';
}

const dimensionLabels: Record<Recommendation['dimension'], string> = {
  gsc: 'GSC Performance',
  meta: 'Meta Completeness',
  structure: 'Content Structure',
  technical: 'Technical',
  linking: 'Internal Linking',
};

const priorityColors: Record<Recommendation['priority'], string> = {
  high: 'bg-red-100 text-red-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-gray-100 text-gray-700',
};

export default function AuditDrillDown({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = use(params);
  const [data, setData] = useState<DrillDownData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recommending, setRecommending] = useState(false);
  const [recommendError, setRecommendError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[] | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/audit/${postId}`);
        if (!res.ok) {
          const body = (await res.json()) as { error: string };
          throw new Error(body.error ?? 'Failed to load page data');
        }
        const json = (await res.json()) as DrillDownData;
        setData(json);
        if (json.recommendations?.recommendations) {
          setRecommendations(json.recommendations.recommendations);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, [postId]);

  const handleGetRecommendations = async () => {
    setRecommending(true);
    setRecommendError(null);
    try {
      const res = await fetch(`/api/audit/${postId}/recommend`, { method: 'POST' });
      if (res.status === 429) {
        setRecommendError('Daily AI token limit reached — try again tomorrow');
        return;
      }
      if (!res.ok) {
        const body = (await res.json()) as { error: string };
        throw new Error(body.error ?? 'Failed to generate recommendations');
      }
      const result = (await res.json()) as RecommendResult;
      setRecommendations(result.recommendations);
    } catch (err) {
      setRecommendError(
        err instanceof Error ? err.message : 'Failed to generate recommendations'
      );
    } finally {
      setRecommending(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="py-16 text-center text-sm text-gray-400">Loading page data...</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <p className="font-medium">Failed to load page</p>
          <p className="mt-1 text-red-600">{error ?? 'Page not found'}</p>
          <Link href="/audit" className="mt-2 inline-block text-red-700 underline">
            Back to Audit list
          </Link>
        </div>
      </div>
    );
  }

  const { page, score } = data;

  const dimensions: Array<{
    key: Recommendation['dimension'];
    label: string;
    score: number;
    description: string;
  }> = score
    ? [
        {
          key: 'gsc',
          label: 'GSC Performance',
          score: score.gscScore,
          description: gscDescription(score.gscScore),
        },
        {
          key: 'meta',
          label: 'Meta Completeness',
          score: score.metaScore,
          description: metaDescription(score.metaScore),
        },
        {
          key: 'structure',
          label: 'Content Structure',
          score: score.structureScore,
          description: structureDescription(score.structureScore),
        },
        {
          key: 'technical',
          label: 'Technical',
          score: score.technicalScore,
          description: technicalDescription(score.technicalScore),
        },
        {
          key: 'linking',
          label: 'Internal Linking',
          score: score.linkingScore,
          description: linkingDescription(score.linkingScore),
        },
      ]
    : [];

  // Group recommendations by dimension
  const recsByDimension: Partial<Record<Recommendation['dimension'], Recommendation[]>> = {};
  if (recommendations) {
    for (const rec of recommendations) {
      if (!recsByDimension[rec.dimension]) {
        recsByDimension[rec.dimension] = [];
      }
      recsByDimension[rec.dimension]!.push(rec);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Breadcrumb */}
      <nav className="mb-4 flex items-center gap-2 text-sm text-gray-500">
        <Link href="/audit" className="hover:text-gray-900">
          Audit
        </Link>
        <span>→</span>
        <span className="text-gray-900">{page.title || '(no title)'}</span>
      </nav>

      {/* Page header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold text-gray-900 leading-tight">
              {page.title || '(no title)'}
            </h1>
            <a
              href={page.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm text-blue-600 hover:underline break-all"
            >
              {page.url}
            </a>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link href={`/refine?postId=${page.id}`}>
              <Button variant="outline" size="sm">
                Open in Refine
              </Button>
            </Link>
          </div>
        </div>

        {score && (
          <div className="mt-3 flex items-center gap-3">
            <span className="text-sm text-gray-500">Total score:</span>
            <ScoreChip score={score.totalScore} max={100} label="Total SEO score" />
            <Badge variant="secondary" className="text-xs">
              {page.postType}
            </Badge>
            <Badge
              variant="secondary"
              className={`text-xs ${page.postStatus === 'publish' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}
            >
              {page.postStatus}
            </Badge>
          </div>
        )}
      </div>

      {/* Dimension score cards */}
      {score ? (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {dimensions.map((dim) => (
            <Card key={dim.key} className="border-gray-200">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-sm font-medium text-gray-700">
                  {dim.label}
                  <ScoreChip score={dim.score} max={20} />
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-500">{dim.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="mb-8 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          No scores found for this page. Run an audit first to see dimension scores.
        </div>
      )}

      {/* AI Recommendations section */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">AI Recommendations</h2>
          {!recommendations && (
            <Button
              onClick={() => void handleGetRecommendations()}
              disabled={recommending || !score}
              size="sm"
            >
              {recommending ? 'Generating recommendations...' : 'Get AI Recommendations'}
            </Button>
          )}
          {recommendations && (
            <Button
              variant="outline"
              onClick={() => void handleGetRecommendations()}
              disabled={recommending}
              size="sm"
            >
              {recommending ? 'Generating recommendations...' : 'Regenerate'}
            </Button>
          )}
        </div>

        {recommendError && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {recommendError}
          </div>
        )}

        {!recommendations && !recommending && !recommendError && (
          <p className="text-sm text-gray-400">
            Click &quot;Get AI Recommendations&quot; to generate prioritised fixes for this page.
          </p>
        )}

        {recommendations && recommendations.length === 0 && (
          <p className="text-sm text-gray-500">
            No recommendations — all dimensions scoring well.
          </p>
        )}

        {recommendations && recommendations.length > 0 && (
          <div className="space-y-6">
            {(Object.keys(recsByDimension) as Recommendation['dimension'][]).map((dim) => (
              <div key={dim}>
                <h3 className="mb-3 text-sm font-semibold text-gray-700">
                  {dimensionLabels[dim]}
                </h3>
                <div className="space-y-3">
                  {recsByDimension[dim]!.map((rec, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-gray-100 bg-gray-50 p-4"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${priorityColors[rec.priority]}`}
                        >
                          {rec.priority}
                        </span>
                        <p className="text-sm font-medium text-gray-800">{rec.issue}</p>
                      </div>
                      <div className="mt-2 rounded bg-white px-3 py-2 text-sm text-gray-600 font-mono border border-gray-100">
                        {rec.fix}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
