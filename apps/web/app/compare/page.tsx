'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Download, ExternalLink, Search, X } from 'lucide-react';
import type { DecisionCard, DecisionDetail, Repository } from '@decisionvault/shared/api';
import { api } from '../../lib/api';
import {
  buildComparisonMarkdown,
  comparisonItems,
  getSharedItems,
  missingComparisonValue,
} from '../../lib/decision-comparison';
import { StatusBadge } from '../../components/ui/Badge';

function downloadMarkdown(markdown: string, filename: string) {
  const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function FieldValue({ value, same, label }: { value: string; same: boolean; label: string }) {
  const missing = value === missingComparisonValue;
  return (
    <div
      className={`rounded-md border p-3 ${
        missing
          ? 'border-slate-800 bg-[#0B0D12]/70'
          : same
            ? 'border-emerald-500/25 bg-emerald-500/[0.04]'
            : 'border-amber-500/25 bg-amber-500/[0.04]'
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
          {label}
        </span>
        {!missing && (
          <span className={`text-[10px] ${same ? 'text-emerald-400' : 'text-amber-300'}`}>
            {same ? 'Same' : 'Different'}
          </span>
        )}
      </div>
      <div
        className={`whitespace-pre-wrap break-words text-xs leading-5 ${missing ? 'italic text-slate-500' : 'text-slate-200'}`}
      >
        {value}
      </div>
    </div>
  );
}

function ItemList({
  items,
  allDecisions,
  itemGetter,
  comparisonComplete,
}: {
  items: string[];
  allDecisions: DecisionDetail[];
  itemGetter: (decision: DecisionDetail) => string[];
  comparisonComplete: boolean;
}) {
  if (!items.length) {
    return <p className="text-xs italic text-slate-500">{missingComparisonValue}</p>;
  }

  const sharedItems = new Set(
    (comparisonComplete ? getSharedItems(allDecisions, itemGetter) : []).map((item) =>
      item.toLocaleLowerCase(),
    ),
  );
  return (
    <ul className="space-y-2">
      {items.map((item, index) => {
        const shared = sharedItems.has(item.toLocaleLowerCase());
        return (
          <li
            key={`${item}-${index}`}
            className="flex items-start justify-between gap-2 rounded-md border border-[#272C38] bg-[#0B0D12]/70 px-3 py-2 text-xs leading-5 text-slate-300"
          >
            <span className="min-w-0 break-words">{item}</span>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-medium uppercase ${
                !comparisonComplete
                  ? 'border border-slate-700 bg-slate-800/50 text-slate-400'
                  : shared
                    ? 'border border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                    : 'border border-amber-500/20 bg-amber-500/5 text-amber-300'
              }`}
            >
              {!comparisonComplete ? 'Pending' : shared ? 'Shared' : 'Only here'}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export default function DecisionComparisonPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repositoryId, setRepositoryId] = useState('');
  const [repositoryLoading, setRepositoryLoading] = useState(true);
  const [repositoryError, setRepositoryError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [decisions, setDecisions] = useState<DecisionCard[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [details, setDetails] = useState<Record<number, DecisionDetail>>({});
  const [detailErrors, setDetailErrors] = useState<Record<number, string>>({});
  const [loadingDetails, setLoadingDetails] = useState<number[]>([]);
  const initializedFromUrl = useRef(false);

  useEffect(() => {
    let active = true;
    api
      .getRepositories()
      .then(({ items }) => {
        if (!active) return;
        setRepositories(items);
        const params = new URLSearchParams(window.location.search);
        const requestedRepoId = params.get('repoId');
        const initialRepoId =
          requestedRepoId && items.some((repo) => String(repo.id) === requestedRepoId)
            ? requestedRepoId
            : String(items[0]?.id ?? '');
        setRepositoryId(initialRepoId);
        const requestedDecisionId = Number(params.get('decisionId'));
        if (Number.isSafeInteger(requestedDecisionId) && requestedDecisionId > 0) {
          setSelectedIds([requestedDecisionId]);
        }
        initializedFromUrl.current = true;
      })
      .catch((error: unknown) => {
        if (active)
          setRepositoryError(
            error instanceof Error ? error.message : 'Failed to load repositories.',
          );
      })
      .finally(() => {
        if (active) setRepositoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!repositoryId) {
      setDecisions([]);
      setSearchLoading(false);
      return;
    }

    let active = true;
    setSearchLoading(true);
    setSearchError(null);
    const timer = window.setTimeout(
      () => {
        api
          .getDecisions({
            repoId: Number(repositoryId),
            q: query.trim() || undefined,
            page: 1,
            pageSize: 100,
          })
          .then((result) => {
            if (active) setDecisions(result.items);
          })
          .catch((error: unknown) => {
            if (active) {
              setDecisions([]);
              setSearchError(
                error instanceof Error ? error.message : 'Failed to search decisions.',
              );
            }
          })
          .finally(() => {
            if (active) setSearchLoading(false);
          });
      },
      query.trim() ? 250 : 0,
    );

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [repositoryId, query]);

  useEffect(() => {
    if (!initializedFromUrl.current) return;
    const pendingIds = selectedIds.filter((id) => !details[id] && !detailErrors[id]);
    if (!pendingIds.length) return;

    let active = true;
    setLoadingDetails((current) => [...new Set([...current, ...pendingIds])]);
    Promise.all(
      pendingIds.map(async (id) => {
        try {
          const detail = await api.getDecision(id);
          if (repositoryId && detail.repoId != null && detail.repoId !== Number(repositoryId)) {
            throw new Error(
              'This decision belongs to a different repository. Remove it and select a decision from this repository.',
            );
          }
          if (active) setDetails((current) => ({ ...current, [id]: detail }));
        } catch (error) {
          if (active) {
            setDetailErrors((current) => ({
              ...current,
              [id]: error instanceof Error ? error.message : 'Failed to load decision details.',
            }));
          }
        }
      }),
    ).finally(() => {
      if (active) setLoadingDetails((current) => current.filter((id) => !pendingIds.includes(id)));
    });

    return () => {
      active = false;
    };
  }, [selectedIds]);

  const selectedDetails = useMemo(
    () =>
      selectedIds.map((id) => details[id]).filter((detail): detail is DecisionDetail => !!detail),
    [selectedIds, details],
  );
  const comparisonComplete = selectedDetails.length === selectedIds.length;
  const isReadyToExport = selectedIds.length >= 2 && comparisonComplete;

  function addDecision(id: number) {
    setSelectedIds((current) =>
      current.length >= 3 || current.includes(id) ? current : [...current, id],
    );
  }

  function replaceDecision(slot: number, id: number) {
    setSelectedIds((current) =>
      current.map((currentId, index) => (index === slot ? id : currentId)),
    );
  }

  function removeDecision(id: number) {
    setSelectedIds((current) => current.filter((currentId) => currentId !== id));
    setDetails((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setDetailErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function swapWithPrevious(slot: number) {
    setSelectedIds((current) => {
      if (slot < 1 || slot >= current.length) return current;
      const swapped = [...current];
      [swapped[slot - 1], swapped[slot]] = [swapped[slot], swapped[slot - 1]];
      return swapped;
    });
  }

  function handleRepositoryChange(value: string) {
    setRepositoryId(value);
    setSelectedIds([]);
    setDetails({});
    setDetailErrors({});
    setQuery('');
  }

  function exportMarkdown() {
    if (!isReadyToExport) return;
    downloadMarkdown(buildComparisonMarkdown(selectedDetails), 'decision-comparison.md');
  }

  const displayedDecisions = decisions.filter((decision) => !selectedIds.includes(decision.id));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-indigo-300">
            Decision Intelligence
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-100">
            Decision Comparison Studio
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Compare two or three recovered decisions using repository records, evidence and linked
            files. Similarities and differences are based only on stored data.
          </p>
        </div>
        <button
          type="button"
          onClick={exportMarkdown}
          disabled={!isReadyToExport}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-indigo-400/30 bg-indigo-500/10 px-4 text-xs font-medium text-indigo-100 transition-colors hover:border-indigo-300/50 hover:bg-indigo-500/15 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          Download Markdown
        </button>
      </header>

      <section className="rounded-xl border border-[#272C38] bg-[#11141B] p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.4fr)]">
          <div>
            <label
              htmlFor="compare-repository"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Repository
            </label>
            <select
              id="compare-repository"
              value={repositoryId}
              onChange={(event) => handleRepositoryChange(event.target.value)}
              disabled={repositoryLoading || repositories.length === 0}
              className="h-10 w-full rounded-md border border-[#272C38] bg-[#0B0D12] px-3 text-xs text-slate-200 focus:border-indigo-400/60 focus:outline-none disabled:opacity-50"
            >
              <option value="">Select a repository</option>
              {repositories.map((repository) => (
                <option key={repository.id} value={repository.id}>
                  {repository.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="compare-search"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Search recovered decisions
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="compare-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search title, summary, or alternatives..."
                disabled={!repositoryId}
                className="h-10 w-full rounded-md border border-[#272C38] bg-[#0B0D12] pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-400/60 focus:outline-none disabled:opacity-50"
              />
            </div>
          </div>
        </div>
        {repositoryError && (
          <p role="alert" className="mt-3 text-xs text-rose-300">
            Could not load repositories: {repositoryError}
          </p>
        )}
        {!repositoryLoading && !repositoryError && repositories.length === 0 && (
          <p className="mt-3 text-xs text-slate-400">
            No repositories found. Import a repository before comparing decisions.
          </p>
        )}
      </section>

      {selectedIds.length > 0 && (
        <section aria-labelledby="comparison-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="comparison-heading" className="text-sm font-semibold text-slate-100">
                Comparison ({selectedIds.length}/3)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Choose at least two decisions. Missing record fields are called out explicitly.
              </p>
            </div>
            {selectedIds.length < 2 && (
              <span className="rounded-md border border-amber-500/20 bg-amber-500/5 px-2.5 py-1.5 text-[11px] text-amber-200">
                Add one more decision to compare
              </span>
            )}
          </div>

          {selectedIds.some((id) => detailErrors[id]) && (
            <div role="alert" className="rounded-lg border border-rose-500/25 bg-rose-500/5 p-3">
              {selectedIds
                .filter((id) => detailErrors[id])
                .map((id) => (
                  <p key={id} className="text-xs text-rose-200">
                    Decision #{id}: {detailErrors[id]}
                  </p>
                ))}
            </div>
          )}

          {selectedIds.length >= 2 && comparisonComplete && (
            <div className="grid gap-3 rounded-xl border border-[#272C38] bg-[#11141B] p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-4">
              <div>
                <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Status
                </span>
                <p className="mt-1 text-xs text-slate-200">
                  {new Set(selectedDetails.map((item) => item.status)).size === 1
                    ? `Same: ${selectedDetails[0].status}`
                    : `Different: ${selectedDetails.map((item) => item.status).join(' · ')}`}
                </p>
              </div>
              {(
                [
                  [
                    'Accepted alternatives',
                    (item: DecisionDetail) => comparisonItems(item).acceptedAlternatives,
                  ],
                  [
                    'Rejected alternatives',
                    (item: DecisionDetail) => comparisonItems(item).rejectedAlternatives,
                  ],
                  [
                    'Technical constraints',
                    (item: DecisionDetail) => comparisonItems(item).constraints,
                  ],
                  ['Linked code files', (item: DecisionDetail) => comparisonItems(item).files],
                ] as const
              ).map(([label, getter]) => {
                const shared = getSharedItems(selectedDetails, getter);
                return (
                  <div key={label}>
                    <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                      Shared {label.toLocaleLowerCase()}
                    </span>
                    <p className="mt-1 text-xs text-slate-200">
                      {shared.length ? shared.join(', ') : 'None documented'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {selectedIds.map((id, index) => {
              const decision = details[id];
              const remainingDecisions = selectedDetails;
              const evidence = decision
                ? [
                    ...decision.decisionEvidence,
                    ...decision.alternatives.flatMap((alternative) => alternative.evidence),
                  ]
                : [];
              const items = decision ? comparisonItems(decision) : null;

              return (
                <article
                  key={id}
                  className="min-w-0 space-y-4 rounded-xl border border-[#272C38] bg-[#11141B] p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-[#272C38] pb-4">
                    <div className="min-w-0">
                      {decision ? (
                        <>
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <StatusBadge status={decision.status} />
                            <span className="font-mono text-[10px] text-slate-500">
                              #{decision.id}
                            </span>
                          </div>
                          <h3 className="text-sm font-semibold leading-5 text-slate-100">
                            {decision.title}
                          </h3>
                        </>
                      ) : (
                        <p className="text-xs text-slate-400">
                          {loadingDetails.includes(id)
                            ? `Loading decision #${id}...`
                            : `Decision #${id}`}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => swapWithPrevious(index)}
                          aria-label={`Swap decision ${index + 1} with previous`}
                          title="Swap with previous"
                          className="rounded-md p-2 text-slate-400 hover:bg-[#202532] hover:text-slate-100"
                        >
                          <ArrowLeftRight className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeDecision(id)}
                        aria-label={`Remove decision ${id}`}
                        title="Remove decision"
                        className="rounded-md p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {decision && items && (
                    <>
                      <FieldValue
                        label="Status"
                        value={decision.status}
                        same={
                          comparisonComplete &&
                          remainingDecisions.length > 1 &&
                          remainingDecisions.every((item) => item.status === decision.status)
                        }
                      />
                      <FieldValue
                        label="Confidence"
                        value={`${Math.round(decision.confidence * 100)}%`}
                        same={
                          comparisonComplete &&
                          remainingDecisions.length > 1 &&
                          remainingDecisions.every(
                            (item) => item.confidence === decision.confidence,
                          )
                        }
                      />
                      <FieldValue
                        label="Evidence verification"
                        value={`${Math.round(decision.verifiedRatio * 100)}% verified · ${evidence.filter((item) => item.verified).length} verified / ${evidence.filter((item) => !item.verified).length} unverified${evidence.length ? '' : ' · no evidence documented'}`}
                        same={
                          comparisonComplete &&
                          remainingDecisions.length > 1 &&
                          remainingDecisions.every(
                            (item) => item.verifiedRatio === decision.verifiedRatio,
                          )
                        }
                      />
                      <section>
                        <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          Decision summary
                        </h4>
                        <FieldValue
                          label="Recovered statement"
                          value={decision.summary || missingComparisonValue}
                          same={
                            comparisonComplete &&
                            remainingDecisions.length > 1 &&
                            remainingDecisions.every((item) => item.summary === decision.summary)
                          }
                        />
                      </section>
                      <section>
                        <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          Accepted alternatives
                        </h4>
                        <ItemList
                          items={items.acceptedAlternatives}
                          allDecisions={remainingDecisions}
                          itemGetter={(item) => comparisonItems(item).acceptedAlternatives}
                          comparisonComplete={comparisonComplete}
                        />
                      </section>
                      <section>
                        <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          Rejected alternatives and reasons
                        </h4>
                        <ItemList
                          items={items.rejectedAlternatives}
                          allDecisions={remainingDecisions}
                          itemGetter={(item) => comparisonItems(item).rejectedAlternatives}
                          comparisonComplete={comparisonComplete}
                        />
                      </section>
                      <section>
                        <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          Technical constraints
                        </h4>
                        <ItemList
                          items={items.constraints}
                          allDecisions={remainingDecisions}
                          itemGetter={(item) => comparisonItems(item).constraints}
                          comparisonComplete={comparisonComplete}
                        />
                      </section>
                      <section>
                        <h4 className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                          Linked code files
                        </h4>
                        <ItemList
                          items={items.files}
                          allDecisions={remainingDecisions}
                          itemGetter={(item) => comparisonItems(item).files}
                          comparisonComplete={comparisonComplete}
                        />
                      </section>
                      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#272C38] pt-3">
                        <Link
                          href={`/decisions/${decision.id}`}
                          className="text-xs font-medium text-indigo-300 hover:text-indigo-200"
                        >
                          Complete decision details
                        </Link>
                        <a
                          href={decision.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200"
                        >
                          Source discussion <ExternalLink className="h-3 w-3" />
                        </a>
                      </footer>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      <section className="rounded-xl border border-[#272C38] bg-[#11141B] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Search results</h2>
          <span className="text-[10px] text-slate-500">
            {repositoryId ? 'From the selected repository' : 'Choose a repository to search'}
          </span>
        </div>
        {searchError && (
          <p role="alert" className="py-5 text-center text-xs text-rose-300">
            Search failed: {searchError}
          </p>
        )}
        {searchLoading && (
          <p className="py-5 text-center text-xs text-slate-500">Searching decisions...</p>
        )}
        {!searchLoading && !searchError && repositoryId && displayedDecisions.length === 0 && (
          <p className="py-5 text-center text-xs text-slate-500">
            {query.trim()
              ? 'No decisions matched this search.'
              : 'No recovered decisions in this repository.'}
          </p>
        )}
        {!repositoryId && !repositoryLoading && !repositoryError && repositories.length > 0 && (
          <p className="py-5 text-center text-xs text-slate-500">
            Select a repository to find recovered decisions.
          </p>
        )}
        {!searchLoading && displayedDecisions.length > 0 && (
          <div className="divide-y divide-[#272C38]">
            {displayedDecisions.map((decision) => (
              <div
                key={decision.id}
                className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={decision.status} />
                    <h3 className="text-xs font-medium text-slate-100">{decision.title}</h3>
                    <span className="font-mono text-[10px] text-slate-500">#{decision.id}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-400">
                    {decision.summary}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-slate-500">
                    Confidence {Math.round(decision.confidence * 100)}% · Evidence verified{' '}
                    {Math.round(decision.verifiedRatio * 100)}%
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {selectedIds.length < 3 && (
                    <button
                      type="button"
                      onClick={() => addDecision(decision.id)}
                      className="rounded-md border border-indigo-400/30 bg-indigo-500/10 px-3 py-2 text-[11px] font-medium text-indigo-100 hover:bg-indigo-500/20"
                    >
                      Add to comparison
                    </button>
                  )}
                  {selectedIds.map((selectedId, slot) => (
                    <button
                      key={selectedId}
                      type="button"
                      onClick={() => replaceDecision(slot, decision.id)}
                      className="rounded-md border border-[#343B4B] px-3 py-2 text-[11px] text-slate-300 hover:border-slate-500 hover:text-white"
                    >
                      Replace #{selectedId}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
