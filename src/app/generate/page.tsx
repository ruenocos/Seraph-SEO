'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScoreChip } from '@/components/score-chip';
import type { ArticleConcept, ArticleOutput } from '@/lib/ai/structured';

type Step = 1 | 2 | 3 | 4;

interface PublishBody {
  title: string;
  content: string;
  status: 'draft';
  meta: {
    _yoast_wpseo_focuskw: string;
    _yoast_wpseo_title: string;
    _yoast_wpseo_metadesc: string;
    _yoast_wpseo_canonical: string;
  };
}

interface WpPostResponse {
  id: number;
}

export default function GeneratePage() {
  const [step, setStep] = useState<Step>(1);
  const [topic, setTopic] = useState('');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [researchResult, setResearchResult] = useState<{ concept: ArticleConcept; gscContext: string } | null>(null);
  const [editedConcept, setEditedConcept] = useState<ArticleConcept | null>(null);
  const [articleResult, setArticleResult] = useState<{
    article: ArticleOutput;
    scores: { meta: number; structure: number };
    draftId: number;
  } | null>(null);
  const [editedHtml, setEditedHtml] = useState('');
  const [editedFields, setEditedFields] = useState({
    focusKeyword: '',
    seoTitle: '',
    metaDescription: '',
    canonical: '',
  });
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [publishResult, setPublishResult] = useState<{ id: number } | null>(null);

  // ── Step 1: Research ──────────────────────────────────────────────────────

  async function handleResearch() {
    if (!topic.trim()) return;
    setLoading(true);
    setLoadingText('Researching topic and generating concept…');
    setError(null);

    try {
      const res = await fetch('/api/generate/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), keyword: keyword.trim() || undefined }),
      });

      const data = await res.json() as { concept?: ArticleConcept; gscContext?: string; error?: string };

      if (!res.ok) {
        if (res.status === 429) {
          setError('Daily AI token limit reached — try again tomorrow.');
        } else {
          setError(data.error ?? 'Research failed — check server logs.');
        }
        return;
      }

      if (!data.concept || !data.gscContext) {
        setError('Unexpected response from research API.');
        return;
      }

      setResearchResult({ concept: data.concept, gscContext: data.gscContext });
      setEditedConcept({ ...data.concept });
      setStep(2);
    } catch {
      setError('Network error — check that the dev server is running.');
    } finally {
      setLoading(false);
      setLoadingText('');
    }
  }

  // ── Step 2: Write ─────────────────────────────────────────────────────────

  async function handleWrite() {
    if (!editedConcept) return;
    setLoading(true);
    setLoadingText('Writing full article…');
    setError(null);

    try {
      const res = await fetch('/api/generate/write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concept: editedConcept }),
      });

      const data = await res.json() as {
        draftId?: number;
        article?: ArticleOutput;
        scores?: { meta: number; structure: number };
        error?: string;
      };

      if (!res.ok) {
        if (res.status === 429) {
          setError('Daily AI token limit reached — try again tomorrow.');
        } else {
          setError(data.error ?? 'Article generation failed — check server logs.');
        }
        return;
      }

      if (!data.article || !data.scores || data.draftId === undefined) {
        setError('Unexpected response from write API.');
        return;
      }

      setArticleResult({ article: data.article, scores: data.scores, draftId: data.draftId });
      setEditedHtml(data.article.contentHtml);
      setEditedFields({
        focusKeyword: data.article.focusKeyword,
        seoTitle: data.article.seoTitle,
        metaDescription: data.article.metaDescription,
        canonical: data.article.canonical,
      });
      setStep(3);
    } catch {
      setError('Network error — check that the dev server is running.');
    } finally {
      setLoading(false);
      setLoadingText('');
    }
  }

  // ── Step 4: Publish ───────────────────────────────────────────────────────

  async function handlePublish() {
    setShowConfirmDialog(false);
    setLoading(true);
    setLoadingText('Publishing to WordPress…');
    setError(null);

    const body: PublishBody = {
      title: editedFields.seoTitle,
      content: editedHtml,
      status: 'draft',
      meta: {
        _yoast_wpseo_focuskw: editedFields.focusKeyword,
        _yoast_wpseo_title: editedFields.seoTitle,
        _yoast_wpseo_metadesc: editedFields.metaDescription,
        _yoast_wpseo_canonical: editedFields.canonical,
      },
    };

    try {
      const res = await fetch('/api/wordpress/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json() as WpPostResponse & { error?: string };

      if (!res.ok) {
        setError(
          data.error ??
            'WordPress publish failed — check WP_APP_PASSWORD and WP_BASE_URL in .env.local.'
        );
        return;
      }

      setPublishResult({ id: data.id });
    } catch {
      setError('Network error publishing to WordPress — check that the dev server is running.');
    } finally {
      setLoading(false);
      setLoadingText('');
    }
  }

  // ── Step Indicator ────────────────────────────────────────────────────────

  const steps: { label: string; num: Step }[] = [
    { label: 'Research', num: 1 },
    { label: 'Review Concept', num: 2 },
    { label: 'Edit Article', num: 3 },
    { label: 'Publish', num: 4 },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Step Indicator */}
      <nav className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s.num} className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                step === s.num
                  ? 'bg-gray-900 text-white'
                  : step > s.num
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              <span className="text-xs font-bold">{s.num}</span>
              <span>{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={`h-px w-6 ${step > s.num ? 'bg-green-400' : 'bg-gray-200'}`} />
            )}
          </div>
        ))}
      </nav>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="mb-6 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 flex items-center gap-2">
          <svg className="animate-spin h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          {loadingText}
        </div>
      )}

      {/* ── Step 1: Topic Input ───────────────────────────────────────────── */}
      {step === 1 && (
        <div className="max-w-xl">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Generate Article</h1>
          <p className="text-sm text-gray-500 mb-6">
            Research a topic and write an SEO-optimized article in Dutch
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Topic <span className="text-red-500">*</span>
              </label>
              <Input
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. boekhouding voor zzp'ers"
                onKeyDown={e => e.key === 'Enter' && !loading && topic.trim() && handleResearch()}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Target keyword{' '}
                <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <Input
                value={keyword}
                onChange={e => setKeyword(e.target.value)}
                placeholder="e.g. zzp boekhouding software"
                onKeyDown={e => e.key === 'Enter' && !loading && topic.trim() && handleResearch()}
              />
            </div>

            <Button
              onClick={handleResearch}
              disabled={loading || !topic.trim()}
              className="w-full"
            >
              {loading ? loadingText : 'Research Topic'}
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 2: Concept Review ────────────────────────────────────────── */}
      {step === 2 && editedConcept && researchResult && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-1">Review Concept</h2>
          <p className="text-sm text-gray-500 mb-6">
            Edit the concept before writing the full article
          </p>

          <div className="grid grid-cols-2 gap-6">
            {/* Left: Editable concept */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Article Concept</CardTitle>
                <CardDescription>Edit before generating the full article</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                    Target Keyword
                  </label>
                  <Input
                    value={editedConcept.keyword}
                    onChange={e =>
                      setEditedConcept({ ...editedConcept, keyword: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                    SEO Title{' '}
                    <span className="text-gray-400 normal-case font-normal">
                      ({editedConcept.seoTitle.length}/60 chars)
                    </span>
                  </label>
                  <Input
                    value={editedConcept.seoTitle}
                    onChange={e =>
                      setEditedConcept({ ...editedConcept, seoTitle: e.target.value })
                    }
                  />
                  {editedConcept.seoTitle.length > 60 && (
                    <p className="text-xs text-amber-600 mt-1">
                      Title is over 60 characters — consider shortening
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                    Meta Description{' '}
                    <span className="text-gray-400 normal-case font-normal">
                      ({editedConcept.metaDescription.length}/160)
                    </span>
                  </label>
                  <Textarea
                    value={editedConcept.metaDescription}
                    onChange={e =>
                      setEditedConcept({ ...editedConcept, metaDescription: e.target.value })
                    }
                    rows={3}
                  />
                  {editedConcept.metaDescription.length > 160 && (
                    <p className="text-xs text-amber-600 mt-1">
                      Meta description is over 160 characters — consider shortening
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                    Article Outline (H2/H3)
                  </label>
                  <div className="space-y-2">
                    {editedConcept.outline.map((heading, idx) => (
                      <div key={idx} className="flex gap-2">
                        <Input
                          value={heading}
                          onChange={e => {
                            const updated = [...editedConcept.outline];
                            updated[idx] = e.target.value;
                            setEditedConcept({ ...editedConcept, outline: updated });
                          }}
                          className="flex-1"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const updated = editedConcept.outline.filter((_, i) => i !== idx);
                            setEditedConcept({ ...editedConcept, outline: updated });
                          }}
                          className="shrink-0 text-gray-400 hover:text-red-600"
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setEditedConcept({
                          ...editedConcept,
                          outline: [...editedConcept.outline, ''],
                        })
                      }
                    >
                      + Add heading
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Right: GSC Insights */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">GSC Insights</CardTitle>
                <CardDescription>Search Console data for this topic</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {researchResult.gscContext.split('\n').map((line, i) => {
                    const isQuery = line.trim().startsWith('- "');
                    return (
                      <p
                        key={i}
                        className={isQuery ? 'font-medium text-blue-700 ml-2' : 'text-gray-600'}
                      >
                        {line}
                      </p>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="mt-6 flex gap-3">
            <Button variant="outline" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              onClick={handleWrite}
              disabled={loading || !editedConcept.keyword.trim() || !editedConcept.seoTitle.trim()}
            >
              {loading ? loadingText : 'Write Full Article'}
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Editor ────────────────────────────────────────────────── */}
      {step === 3 && articleResult && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Edit Article</h2>
              <p className="text-sm text-gray-500">
                Draft saved — ID #{articleResult.draftId}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-500 mr-1">Self-verify:</span>
              <ScoreChip
                score={articleResult.scores.meta}
                max={20}
                label="Meta score"
              />
              <span className="text-xs text-gray-400">Meta</span>
              <ScoreChip
                score={articleResult.scores.structure}
                max={20}
                label="Structure score"
              />
              <span className="text-xs text-gray-400">Structure</span>
            </div>
          </div>

          {/* Editor panes */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Raw HTML
              </p>
              <textarea
                value={editedHtml}
                onChange={e => setEditedHtml(e.target.value)}
                rows={24}
                className="w-full rounded-md border border-gray-300 font-mono text-xs p-3 resize-y focus:outline-none focus:ring-2 focus:ring-gray-900"
                spellCheck={false}
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Preview
              </p>
              <div
                className="border border-gray-200 rounded-md p-4 overflow-auto min-h-[24rem] text-sm leading-relaxed
                  [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2
                  [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-6 [&_h2]:mb-2
                  [&_h3]:text-lg [&_h3]:font-medium [&_h3]:mt-4 [&_h3]:mb-1
                  [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mt-1"
                dangerouslySetInnerHTML={{ __html: editedHtml }}
              />
            </div>
          </div>

          {/* Yoast SEO Fields */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Yoast SEO Fields</CardTitle>
              <CardDescription>These will be written to WordPress meta on publish</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                  Focus Keyword
                </label>
                <Input
                  value={editedFields.focusKeyword}
                  onChange={e =>
                    setEditedFields({ ...editedFields, focusKeyword: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                  SEO Title
                </label>
                <Input
                  value={editedFields.seoTitle}
                  onChange={e =>
                    setEditedFields({ ...editedFields, seoTitle: e.target.value })
                  }
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                  Meta Description{' '}
                  <span className="text-gray-400 normal-case font-normal">
                    ({editedFields.metaDescription.length}/160)
                  </span>
                </label>
                <Textarea
                  value={editedFields.metaDescription}
                  onChange={e =>
                    setEditedFields({ ...editedFields, metaDescription: e.target.value })
                  }
                  rows={2}
                />
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                  Canonical URL
                </label>
                <Input
                  value={editedFields.canonical}
                  onChange={e =>
                    setEditedFields({ ...editedFields, canonical: e.target.value })
                  }
                  placeholder="/blog/article-slug"
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button onClick={() => setStep(4)}>Continue to Publish</Button>
          </div>
        </div>
      )}

      {/* ── Step 4: Publish ───────────────────────────────────────────────── */}
      {step === 4 && (
        <div className="max-w-xl">
          <h2 className="text-xl font-bold text-gray-900 mb-1">Publish to WordPress</h2>
          <p className="text-sm text-gray-500 mb-6">
            Review and publish the article as a draft in WordPress
          </p>

          <Card className="mb-6">
            <CardContent className="pt-6 space-y-3">
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Article title
                </p>
                <p className="text-base font-semibold text-gray-900 mt-0.5">
                  {editedFields.seoTitle || '(no title)'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Focus keyword
                </p>
                <p className="text-sm text-gray-700 mt-0.5">
                  {editedFields.focusKeyword || '(none)'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                  Canonical
                </p>
                <p className="text-sm text-gray-700 mt-0.5 font-mono">
                  {editedFields.canonical || '(not set)'}
                </p>
              </div>
            </CardContent>
          </Card>

          {publishResult ? (
            <div className="rounded-md border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-800">
              <p className="font-semibold">Published successfully!</p>
              <p className="mt-1">
                WordPress Post ID: <span className="font-mono font-bold">{publishResult.id}</span>
              </p>
              <p className="mt-2 text-green-700">
                Check your WordPress admin to review and promote to published when ready.
              </p>
            </div>
          ) : (
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(3)}>
                Back to Editor
              </Button>
              <Button
                onClick={() => setShowConfirmDialog(true)}
                disabled={loading}
              >
                {loading ? loadingText : 'Publish to WordPress as Draft'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── Confirm Publish Dialog ─────────────────────────────────────────── */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish to WordPress?</DialogTitle>
            <DialogDescription>
              This will create a new draft post in WordPress. The post will not be publicly visible
              until you promote it to published in the WordPress admin.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirmDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handlePublish}>Confirm — Publish as Draft</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
