'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ScoreChip } from '@/components/score-chip';

// ── Types ────────────────────────────────────────────────────────────────────

interface ChecklistResult {
  wordCount: number;
  hasH1: boolean;
  h2Count: number;
  keywordPresent: boolean;
  hasMeta: boolean;
}

interface RefinedFields {
  contentHtml: string;
  focusKeyword: string;
  seoTitle: string;
  metaDescription: string;
  canonical: string;
}

interface RefineApiResponse {
  draftId: number;
  checklist: ChecklistResult;
  original: string;
  refined: RefinedFields;
  scores: { meta: number; structure: number };
}

interface EditedFields {
  focusKeyword: string;
  seoTitle: string;
  metaDescription: string;
  canonical: string;
}

// ── Step indicator ───────────────────────────────────────────────────────────

function StepIndicator({ current }: { current: number }) {
  const steps = ['Input', 'Review', 'Edit', 'Publish'];
  return (
    <div className="flex items-center gap-2 mb-6">
      {steps.map((label, i) => {
        const step = i + 1;
        const isActive = step === current;
        const isDone = step < current;
        return (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                isDone
                  ? 'bg-green-600 text-white'
                  : isActive
                  ? 'bg-gray-900 text-white'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {isDone ? '✓' : step}
            </div>
            <span
              className={`text-sm ${isActive ? 'font-medium text-gray-900' : 'text-gray-500'}`}
            >
              {label}
            </span>
            {i < steps.length - 1 && (
              <div className="mx-1 h-px w-8 bg-gray-200" />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Checklist card ───────────────────────────────────────────────────────────

function ChecklistCard({
  checklist,
  keyword,
}: {
  checklist: ChecklistResult;
  keyword: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Pre-AI Checklist (original draft)</CardTitle>
        <CardDescription>Analysis run before AI refinement</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-600">Word count:</span>
            <Badge variant={checklist.wordCount >= 300 ? 'default' : 'destructive'}>
              {checklist.wordCount} words
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-600">H1:</span>
            <Badge variant={checklist.hasH1 ? 'default' : 'destructive'}>
              {checklist.hasH1 ? 'Present' : 'Missing'}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-600">H2 headings:</span>
            <Badge
              variant={
                checklist.h2Count >= 2
                  ? 'default'
                  : checklist.h2Count === 1
                  ? 'secondary'
                  : 'destructive'
              }
            >
              {checklist.h2Count} H2{checklist.h2Count !== 1 ? 's' : ''}
            </Badge>
          </div>
          {keyword && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-600">Keyword present:</span>
              <Badge variant={checklist.keywordPresent ? 'default' : 'destructive'}>
                {checklist.keywordPresent ? 'Yes' : 'No'}
              </Badge>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function RefinePage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1 inputs
  const [rawText, setRawText] = useState('');
  const [keyword, setKeyword] = useState('');
  const [contextNotes, setContextNotes] = useState('');

  // Loading / error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // API result
  const [result, setResult] = useState<RefineApiResponse | null>(null);

  // Step 3 editable fields
  const [editedFields, setEditedFields] = useState<EditedFields>({
    focusKeyword: '',
    seoTitle: '',
    metaDescription: '',
    canonical: '',
  });

  // Step 4 publish
  const [publishMode, setPublishMode] = useState<'new' | 'update'>('new');
  const [updatePostId, setUpdatePostId] = useState('');
  const [publishResult, setPublishResult] = useState<{ id: number } | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // ── Handlers ──────────────────────────────────────────────────────────────

  async function handleRefine() {
    if (!rawText.trim()) {
      setError('Paste your draft before refining.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawText,
          targetKeyword: keyword,
          contextNotes,
        }),
      });

      const data = await res.json() as RefineApiResponse & { error?: string };

      if (!res.ok) {
        setError(data.error ?? `Request failed with status ${res.status}`);
        setLoading(false);
        return;
      }

      setResult(data);
      setEditedFields({
        focusKeyword: data.refined.focusKeyword,
        seoTitle: data.refined.seoTitle,
        metaDescription: data.refined.metaDescription,
        canonical: data.refined.canonical,
      });
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish() {
    if (!result) return;
    setPublishing(true);
    setPublishError(null);

    const postBody = {
      title: editedFields.seoTitle || result.refined.seoTitle,
      content: result.refined.contentHtml,
      status: 'draft',
      meta: {
        _yoast_wpseo_focuskw: editedFields.focusKeyword,
        _yoast_wpseo_title: editedFields.seoTitle,
        _yoast_wpseo_metadesc: editedFields.metaDescription,
        _yoast_wpseo_canonical: editedFields.canonical,
      },
    };

    try {
      let res: Response;

      if (publishMode === 'update' && updatePostId) {
        res = await fetch(`/api/wordpress/posts/${updatePostId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(postBody),
        });
      } else {
        res = await fetch('/api/wordpress/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(postBody),
        });
      }

      const data = await res.json() as { id?: number; error?: string };

      if (!res.ok) {
        setPublishError(
          data.error ?? `WordPress request failed with status ${res.status} — check WP_APP_PASSWORD in .env.local`
        );
        setPublishing(false);
        return;
      }

      setPublishResult({ id: data.id ?? 0 });
    } catch (err) {
      setPublishError(
        err instanceof Error ? err.message : 'WordPress connection failed — check WP_APP_PASSWORD in .env.local'
      );
    } finally {
      setPublishing(false);
      setShowConfirmDialog(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Refine</h1>
        <p className="mt-1 text-sm text-gray-500">
          Paste a coworker draft and let AI restructure it into publish-ready content.
        </p>
      </div>

      <StepIndicator current={step} />

      {/* ── Step 1: Input ── */}
      {step === 1 && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Paste your draft</CardTitle>
              <CardDescription>
                Paste the raw draft text. HTML or plain text both work.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Draft content
                </label>
                <Textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste the raw draft here…"
                  className="min-h-[200px] font-mono text-sm"
                  rows={8}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Target keyword{' '}
                  <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="e.g. zakelijke rekening openen"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Context notes for the AI{' '}
                  <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <Textarea
                  value={contextNotes}
                  onChange={(e) => setContextNotes(e.target.value)}
                  placeholder="Any extra context: target audience, tone, missing points to add…"
                  rows={3}
                />
              </div>

              {error && (
                <p className="text-sm text-red-600">
                  {error}
                </p>
              )}

              <Button
                onClick={handleRefine}
                disabled={loading || !rawText.trim()}
                className="w-full sm:w-auto"
              >
                {loading ? 'Refining article with AI…' : 'Analyze & Refine'}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ── Step 2: Checklist + transition to Step 3 ── */}
      {step === 2 && result && (
        <div className="space-y-4">
          <ChecklistCard checklist={result.checklist} keyword={keyword} />

          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-green-700 font-medium">
                AI refinement complete. Review the before/after below.
              </p>
            </CardContent>
          </Card>

          <Button onClick={() => setStep(3)}>Review Refined Article</Button>
        </div>
      )}

      {/* ── Step 3: Before/After + Yoast Fields ── */}
      {step === 3 && result && (
        <div className="space-y-6">
          <ChecklistCard checklist={result.checklist} keyword={keyword} />

          {/* Before / After columns */}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-gray-600">Original draft</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-96 overflow-y-auto rounded border bg-gray-50 p-3">
                  <pre className="whitespace-pre-wrap text-xs text-gray-700 font-mono">
                    {result.original}
                  </pre>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm font-medium text-gray-600">Refined article</CardTitle>
              </CardHeader>
              <CardContent>
                <div
                  className="h-96 overflow-y-auto rounded border bg-white p-3 prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: result.refined.contentHtml }}
                />
              </CardContent>
            </Card>
          </div>

          {/* Score chips */}
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">AI output scores:</span>
            <ScoreChip score={result.scores.meta} max={20} label="Meta score" />
            <span className="text-xs text-gray-500">Meta</span>
            <ScoreChip score={result.scores.structure} max={20} label="Structure score" />
            <span className="text-xs text-gray-500">Structure</span>
          </div>

          {/* Yoast fields editor */}
          <Card>
            <CardHeader>
              <CardTitle>Yoast Fields</CardTitle>
              <CardDescription>
                Review and edit the SEO fields before publishing. These will be written to Yoast SEO meta.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Focus Keyword
                </label>
                <Input
                  value={editedFields.focusKeyword}
                  onChange={(e) =>
                    setEditedFields((f) => ({ ...f, focusKeyword: e.target.value }))
                  }
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  SEO Title
                </label>
                <Input
                  value={editedFields.seoTitle}
                  onChange={(e) =>
                    setEditedFields((f) => ({ ...f, seoTitle: e.target.value }))
                  }
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-sm font-medium text-gray-700">
                    Meta Description
                  </label>
                  <span
                    className={`text-xs ${
                      editedFields.metaDescription.length > 160
                        ? 'text-red-600'
                        : editedFields.metaDescription.length >= 120
                        ? 'text-green-600'
                        : 'text-gray-400'
                    }`}
                  >
                    ({editedFields.metaDescription.length}/160 chars)
                  </span>
                </div>
                <Textarea
                  value={editedFields.metaDescription}
                  onChange={(e) =>
                    setEditedFields((f) => ({ ...f, metaDescription: e.target.value }))
                  }
                  rows={3}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Canonical URL
                </label>
                <Input
                  value={editedFields.canonical}
                  onChange={(e) =>
                    setEditedFields((f) => ({ ...f, canonical: e.target.value }))
                  }
                  placeholder="/blog/article-slug"
                />
              </div>
            </CardContent>
          </Card>

          <Button onClick={() => setStep(4)}>I&apos;m done editing</Button>
        </div>
      )}

      {/* ── Step 4: Publish ── */}
      {step === 4 && result && (
        <div className="space-y-4">
          {publishResult ? (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm font-medium text-green-700">
                  Published to WordPress as draft! Post ID:{' '}
                  <a
                    href={`/api/wordpress/posts/${publishResult.id}`}
                    className="underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {publishResult.id}
                  </a>
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Publish to WordPress</CardTitle>
                <CardDescription>
                  The article will be created as a draft. You promote it to published in WordPress.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Publish mode
                  </label>
                  <Select
                    value={publishMode}
                    onValueChange={(v) => setPublishMode(v as 'new' | 'update')}
                  >
                    <SelectTrigger className="w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New Post</SelectItem>
                      <SelectItem value="update">Update Existing Post</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {publishMode === 'update' && (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      WordPress Post ID
                    </label>
                    <Input
                      type="number"
                      value={updatePostId}
                      onChange={(e) => setUpdatePostId(e.target.value)}
                      placeholder="e.g. 1234"
                      className="w-64"
                    />
                  </div>
                )}

                {publishError && (
                  <p className="text-sm text-red-600">{publishError}</p>
                )}

                <Button
                  onClick={() => setShowConfirmDialog(true)}
                  disabled={publishing || (publishMode === 'update' && !updatePostId.trim())}
                >
                  Publish to WordPress as Draft
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Confirm dialog */}
          <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirm publish</DialogTitle>
                <DialogDescription>
                  Are you sure you want to publish this article to WordPress as a draft?
                  {publishMode === 'update' && updatePostId && (
                    <> This will overwrite post ID {updatePostId}.</>
                  )}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowConfirmDialog(false)}
                  disabled={publishing}
                >
                  Cancel
                </Button>
                <Button onClick={handlePublish} disabled={publishing}>
                  {publishing ? 'Publishing…' : 'Yes, publish as draft'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}
