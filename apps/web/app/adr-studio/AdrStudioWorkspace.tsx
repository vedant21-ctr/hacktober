'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import ReactMarkdown, { type Components } from 'react-markdown';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  LoaderCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { DecisionCard, DecisionDetail, Repository } from '@decisionvault/shared/api';
import { api } from '../../lib/api';
import {
  adrDate,
  adrFilename,
  adrIdForDecision,
  adrSections,
  buildAdrJson,
  buildAdrMarkdown,
  type AdrSection,
} from '../../lib/adr';
import { createAdrPdf } from '../../lib/adr-pdf';

type ViewMode = 'preview' | 'source';
type Notice = { kind: 'success' | 'error'; text: string } | null;

const allSections = new Set<AdrSection>(adrSections.map((section) => section.id));

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-5 border-b border-[#272C38] pb-4 text-2xl font-semibold tracking-tight text-slate-100">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3 mt-8 border-b border-[#272C38] pb-2 text-lg font-semibold text-slate-100">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-2 mt-5 text-sm font-semibold text-slate-200">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-300">
      {children}
    </h4>
  ),
  p: ({ children }) => <p className="my-3 text-sm leading-7 text-slate-300">{children}</p>,
  ul: ({ children }) => (
    <ul className="my-3 list-disc space-y-2 pl-6 text-sm leading-6 text-slate-300">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="my-3 list-decimal space-y-2 pl-6 text-sm leading-6 text-slate-300">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-4 border-l-2 border-indigo-400/70 pl-4 text-sm leading-7 text-slate-400">
      {children}
    </blockquote>
  ),
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-indigo-300 underline decoration-indigo-500/40 underline-offset-2 hover:text-indigo-200"
    >
      {children}
      <ExternalLink className="ml-1 inline h-3 w-3" />
    </a>
  ),
  code: ({ children }) => (
    <code className="rounded bg-[#202532] px-1.5 py-0.5 font-mono text-[0.9em] text-indigo-200">
      {children}
    </code>
  ),
  hr: () => <hr className="my-6 border-[#272C38]" />,
  strong: ({ children }) => <strong className="font-semibold text-slate-100">{children}</strong>,
};

function saveDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdrStudioWorkspace() {
  const searchParams = useSearchParams();
  const deepLinkedId = searchParams.get('decisionId');
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repoId, setRepoId] = useState('');
  const [reloadRepositories, setReloadRepositories] = useState(0);
  const [repoLoading, setRepoLoading] = useState(true);
  const [repoError, setRepoError] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<DecisionCard[]>([]);
  const [decisionLoading, setDecisionLoading] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<DecisionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [reloadDetail, setReloadDetail] = useState(0);
  const [title, setTitle] = useState('');
  const [sections, setSections] = useState<Set<AdrSection>>(() => new Set(allSections));
  const [markdown, setMarkdown] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('preview');
  const [edited, setEdited] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [refreshDecisions, setRefreshDecisions] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .getRepositories()
      .then((result) => {
        if (active) setRepositories(result.items);
      })
      .catch((error: unknown) => {
        if (active)
          setRepoError(error instanceof Error ? error.message : 'Failed to load repositories');
      })
      .finally(() => {
        if (active) setRepoLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadRepositories]);

  useEffect(() => {
    if (deepLinkedId && /^\d+$/.test(deepLinkedId)) setSelectedId(deepLinkedId);
  }, [deepLinkedId]);

  useEffect(() => {
    let active = true;
    setDecisionLoading(true);
    setDecisionError(null);
    const timer = window.setTimeout(
      () => {
        api
          .getDecisions({
            repoId: repoId ? Number(repoId) : undefined,
            q: search.trim() || undefined,
            page: 1,
            pageSize: 100,
          })
          .then((result) => {
            if (active) setDecisions(result.items);
          })
          .catch((error: unknown) => {
            if (active) {
              setDecisions([]);
              setDecisionError(error instanceof Error ? error.message : 'Failed to load decisions');
            }
          })
          .finally(() => {
            if (active) setDecisionLoading(false);
          });
      },
      search.trim() ? 250 : 0,
    );

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [repoId, search, refreshDecisions]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setMarkdown('');
      setTitle('');
      setEdited(false);
      setDetailError(null);
      return;
    }

    let active = true;
    setDetail(null);
    setMarkdown('');
    setTitle('');
    setEdited(false);
    setDetailLoading(true);
    setDetailError(null);
    api
      .getDecision(Number(selectedId))
      .then((result) => {
        if (!active) return;
        setDetail(result);
        setTitle(result.title);
        setMarkdown(buildAdrMarkdown(result, result.title, sections));
        setEdited(false);
        setViewMode('preview');
      })
      .catch((error: unknown) => {
        if (active) {
          setDetailError(error instanceof Error ? error.message : 'Failed to load decision detail');
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, reloadDetail]);

  const decisionOption = useMemo(
    () => decisions.find((decision) => String(decision.id) === selectedId),
    [decisions, selectedId],
  );
  const selectedOutsideResults =
    detail && !decisionOption && String(detail.id) === selectedId ? detail : null;

  function generateDocument() {
    if (!detail) return;
    setMarkdown(buildAdrMarkdown(detail, title, sections));
    setEdited(false);
    setViewMode('preview');
    setNotice({ kind: 'success', text: 'ADR regenerated from the selected recovered decision.' });
  }

  function toggleSection(section: AdrSection) {
    setSections((current) => {
      const next = new Set(current);
      if (next.has(section)) next.delete(section);
      else next.add(section);
      return next;
    });
  }

  async function copyDocument() {
    try {
      await navigator.clipboard.writeText(markdown);
      setNotice({ kind: 'success', text: 'Markdown copied to the clipboard.' });
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error
            ? `Could not copy the document: ${error.message}`
            : 'Clipboard access is unavailable.',
      });
    }
  }

  function resetEdits() {
    if (!detail || !window.confirm('Discard edits and restore the generated ADR?')) return;
    setMarkdown(buildAdrMarkdown(detail, title, sections));
    setEdited(false);
    setNotice({
      kind: 'success',
      text: 'Document edits were reset. The recovered decision was not changed.',
    });
  }

  function exportMarkdown() {
    if (!detail || !markdown) return;
    saveDownload(
      new Blob([markdown], { type: 'text/markdown;charset=utf-8' }),
      adrFilename(detail.id, title, 'md'),
    );
    setNotice({ kind: 'success', text: 'Markdown file exported.' });
  }

  function exportJson() {
    if (!detail || !markdown) return;
    const json = buildAdrJson(detail, markdown, title);
    saveDownload(
      new Blob([`${JSON.stringify(json, null, 2)}\n`], { type: 'application/json;charset=utf-8' }),
      adrFilename(detail.id, title, 'json'),
    );
    setNotice({ kind: 'success', text: 'JSON document and evidence metadata exported.' });
  }

  async function exportPdf() {
    if (!detail || !markdown) return;
    setPdfLoading(true);
    try {
      saveDownload(createAdrPdf(markdown), adrFilename(detail.id, title, 'pdf'));
      setNotice({ kind: 'success', text: 'PDF document exported with source links.' });
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error
            ? `Could not create PDF: ${error.message}`
            : 'Could not create PDF.',
      });
    } finally {
      setPdfLoading(false);
    }
  }

  const verifiedCount = detail
    ? [
        ...detail.decisionEvidence,
        ...detail.alternatives.flatMap((alternative) => alternative.evidence),
      ].filter((item) => item.verified).length
    : 0;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-indigo-300">
            <FileText className="h-3.5 w-3.5" /> Decision Intelligence
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">ADR Studio</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Draft an Architecture Decision Record from recovered decisions and traceable evidence.
          </p>
        </div>
        {detail && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void copyDocument()}
              disabled={!markdown}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Markdown
            </button>
            <button
              type="button"
              onClick={exportMarkdown}
              disabled={!markdown}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> .md
            </button>
            <button
              type="button"
              onClick={() => void exportPdf()}
              disabled={!markdown || pdfLoading}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40"
            >
              {pdfLoading ? (
                <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}{' '}
              .pdf
            </button>
            <button
              type="button"
              onClick={exportJson}
              disabled={!markdown}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs font-medium text-slate-300 hover:text-white disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> .json
            </button>
          </div>
        )}
      </header>

      {notice && (
        <div
          role={notice.kind === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs ${notice.kind === 'error' ? 'border-rose-500/30 bg-rose-500/5 text-rose-200' : 'border-emerald-500/25 bg-emerald-500/5 text-emerald-200'}`}
        >
          {notice.kind === 'error' ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[350px_minmax(0,1fr)]">
        <section
          className="space-y-4 rounded-xl border border-[#272C38] bg-[#181C25] p-4"
          aria-label="ADR configuration"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Configuration</h2>
            <p className="mt-1 text-xs text-slate-500">
              Select recovered data; your document edits remain local.
            </p>
          </div>

          {repoError && (
            <div
              role="alert"
              className="rounded-md border border-rose-500/25 bg-rose-500/5 p-3 text-xs text-rose-200"
            >
              {repoError}
              <button
                type="button"
                onClick={() => {
                  setRepoError(null);
                  setRepoLoading(true);
                  setReloadRepositories((n) => n + 1);
                }}
                className="ml-2 underline"
              >
                Retry
              </button>
            </div>
          )}

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">Repository</span>
            <select
              aria-label="Repository"
              value={repoId}
              onChange={(event) => {
                setRepoId(event.target.value);
                setSelectedId('');
                setNotice(null);
              }}
              disabled={repoLoading}
              className="h-10 w-full rounded-md border border-[#272C38] bg-[#11141B] px-3 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
            >
              <option value="">All repositories</option>
              {repositories.map((repository) => (
                <option key={repository.id} value={repository.id}>
                  {repository.fullName}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">
              Search decisions
            </span>
            <span className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                maxLength={200}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search title or rationale..."
                className="h-10 w-full rounded-md border border-[#272C38] bg-[#11141B] pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">
              Recovered decision
            </span>
            <select
              aria-label="Recovered decision"
              value={selectedId}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setNotice(null);
              }}
              className="min-h-10 w-full rounded-md border border-[#272C38] bg-[#11141B] px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Choose a recovered decision</option>
              {selectedOutsideResults && (
                <option value={selectedOutsideResults.id}>{selectedOutsideResults.title}</option>
              )}
              {decisions.map((decision) => (
                <option key={decision.id} value={decision.id}>
                  #{decision.id} · {decision.title}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-lg border border-[#272C38] bg-[#11141B] p-3">
            <div className="mb-2 text-xs font-medium text-slate-300">Document sections</div>
            <div className="space-y-2">
              {adrSections.map((section) => (
                <label
                  key={section.id}
                  className="flex cursor-pointer items-start gap-2 text-xs text-slate-400 hover:text-slate-200"
                >
                  <input
                    type="checkbox"
                    checked={sections.has(section.id)}
                    onChange={() => toggleSection(section.id)}
                    className="mt-0.5 h-3.5 w-3.5 rounded border-[#3B4252] bg-[#181C25] accent-indigo-500 focus:ring-indigo-500"
                  />
                  <span>{section.label}</span>
                </label>
              ))}
            </div>
          </div>

          {detail && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-slate-400">ADR title</span>
              <input
                value={title}
                maxLength={180}
                onChange={(event) => setTitle(event.target.value)}
                className="h-10 w-full rounded-md border border-[#272C38] bg-[#11141B] px-3 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              />
            </label>
          )}

          {decisionError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-rose-500/25 bg-rose-500/5 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              {decisionError}
              <button
                type="button"
                onClick={() => setRefreshDecisions((n) => n + 1)}
                className="ml-auto underline"
              >
                Retry
              </button>
            </div>
          )}
          {detailError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-rose-500/25 bg-rose-500/5 p-3 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 flex-none" />
              {detailError}
              <button
                type="button"
                onClick={() => setReloadDetail((n) => n + 1)}
                className="ml-auto underline"
              >
                Retry
              </button>
            </div>
          )}

          {repoLoading || decisionLoading || detailLoading ? (
            <div className="space-y-2" role="status" aria-label="Loading ADR data">
              <div className="h-9 animate-pulse rounded-md bg-[#202532]" />
              <div className="h-9 animate-pulse rounded-md bg-[#202532]" />
            </div>
          ) : null}

          {!repoLoading && repositories.length === 0 && !repoError && (
            <div className="rounded-lg border border-dashed border-[#3B4252] p-4 text-center">
              <p className="text-xs text-slate-400">No repositories are available yet.</p>
              <Link
                href="/import"
                className="mt-2 inline-flex text-xs font-medium text-indigo-300 hover:text-indigo-200"
              >
                Import a repository
              </Link>
            </div>
          )}

          {!decisionLoading &&
            !decisionError &&
            decisions.length === 0 &&
            repositories.length > 0 && (
              <div className="rounded-lg border border-dashed border-[#3B4252] p-4 text-center text-xs text-slate-500">
                No recovered decisions match this selection.
              </div>
            )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={generateDocument}
              disabled={!detail || detailLoading}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-indigo-500 px-3 text-xs font-semibold text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Sparkles className="h-4 w-4" /> {markdown ? 'Regenerate ADR' : 'Generate ADR'}
            </button>
            <button
              type="button"
              onClick={resetEdits}
              disabled={!detail || !edited}
              title="Reset local document edits"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#272C38] bg-[#11141B] px-3 text-xs text-slate-300 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
          {edited && (
            <p className="text-[11px] text-amber-300">
              Local edits are not saved to the recovered decision.
            </p>
          )}
        </section>

        <section
          className="min-w-0 overflow-hidden rounded-xl border border-[#272C38] bg-[#181C25]"
          aria-label="ADR document"
        >
          <div className="flex flex-col gap-3 border-b border-[#272C38] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-8 w-8 flex-none place-items-center rounded-md bg-indigo-500/10 text-indigo-300">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-xs font-semibold text-slate-100">
                  {detail
                    ? `${adrIdForDecision(detail.id)} · ${title || detail.title}`
                    : 'Document preview'}
                </h2>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {detail
                    ? `${detail.status} · ${adrDate(detail) || 'Date not documented'} · ${verifiedCount} verified citations`
                    : 'Generated from a recovered decision'}
                </p>
              </div>
            </div>
            {detail && (
              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex rounded-md border border-[#272C38] bg-[#11141B] p-0.5"
                  role="group"
                  aria-label="Document view"
                >
                  <button
                    type="button"
                    aria-pressed={viewMode === 'preview'}
                    onClick={() => setViewMode('preview')}
                    className={`inline-flex h-7 items-center gap-1.5 rounded px-2 text-[11px] ${viewMode === 'preview' ? 'bg-[#272C38] text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <FileText className="h-3 w-3" />
                    Preview
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'source'}
                    onClick={() => setViewMode('source')}
                    className={`inline-flex h-7 items-center gap-1.5 rounded px-2 text-[11px] ${viewMode === 'source' ? 'bg-[#272C38] text-slate-100' : 'text-slate-500 hover:text-slate-300'}`}
                  >
                    <Code2 className="h-3 w-3" />
                    Markdown
                  </button>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300">
                  <ShieldCheck className="h-3 w-3" /> Verified evidence only labelled as verified
                </span>
              </div>
            )}
          </div>

          <div className="max-h-[calc(100vh-225px)] min-h-[560px] overflow-y-auto p-4 sm:p-7">
            {detailLoading && (
              <div className="space-y-4" role="status" aria-label="Loading selected decision">
                <div className="h-8 w-2/3 animate-pulse rounded bg-[#202532]" />
                <div className="h-4 w-1/3 animate-pulse rounded bg-[#202532]" />
                <div className="mt-10 h-20 animate-pulse rounded bg-[#202532]" />
                <div className="h-40 animate-pulse rounded bg-[#202532]" />
              </div>
            )}
            {!detailLoading && !detail && !detailError && (
              <div className="grid min-h-[500px] place-items-center text-center">
                <div className="max-w-sm">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-[#272C38] bg-[#11141B] text-indigo-300">
                    <FileText className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-sm font-semibold text-slate-200">
                    Choose a recovered decision
                  </h3>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    ADR Studio creates a document from the decision record, alternatives, evidence
                    and code mappings. Missing information is called out rather than invented.
                  </p>
                </div>
              </div>
            )}
            {!detailLoading && detail && !markdown && (
              <div className="grid min-h-[500px] place-items-center text-center text-xs text-slate-500">
                ADR generation is ready. Select{' '}
                <strong className="mx-1 text-slate-300">Generate ADR</strong> to create the
                document.
              </div>
            )}
            {!detailLoading && detail && markdown && viewMode === 'preview' && (
              <>
                {process.env.NEXT_PUBLIC_API_MODE === 'mock' && (
                  <div className="mb-5 rounded-md border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-200">
                    Contract fixture data · sample content, not live repository records.
                  </div>
                )}
                <article className="mx-auto max-w-3xl">
                  <ReactMarkdown components={markdownComponents}>{markdown}</ReactMarkdown>
                </article>
              </>
            )}
            {!detailLoading && detail && markdown && viewMode === 'source' && (
              <label className="block">
                <span className="sr-only">Edit ADR Markdown source</span>
                <textarea
                  aria-label="Edit ADR Markdown source"
                  value={markdown}
                  onChange={(event) => {
                    setMarkdown(event.target.value);
                    setEdited(true);
                  }}
                  spellCheck={false}
                  className="min-h-[520px] w-full resize-y rounded-lg border border-[#272C38] bg-[#11141B] p-4 font-mono text-xs leading-6 text-slate-200 outline-none focus:border-indigo-500"
                />
              </label>
            )}
            {edited && (
              <div className="mt-5 flex items-center gap-2 rounded-md border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-200">
                <AlertCircle className="h-3.5 w-3.5 flex-none" /> Edited draft only. Recovered
                decision records and evidence remain unchanged.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
