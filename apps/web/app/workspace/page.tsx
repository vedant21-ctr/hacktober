'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock3, Download, ExternalLink, Folder, Plus, Search, Trash2 } from 'lucide-react';
import type { DecisionDetail } from '@decisionvault/shared/api';
import { StatusBadge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { api } from '../../lib/api';
import {
  addPersonalNote,
  createCollection,
  deleteCollection,
  deletePersonalNote,
  editPersonalNote,
  removeSavedDecision,
  setCollectionMembership,
  type PersonalDecisionNote,
} from '../../lib/workspace-store';
import { useWorkspaceData } from '../../lib/useWorkspaceData';
import { buildWorkspaceJson, buildWorkspaceMarkdown } from '../../lib/workspace-export';

const MAX_RECENT = 8;

function downloadFile(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PersonalNotesEditor({
  decisionId,
  notes,
  onSave,
  onDelete,
}: {
  decisionId: number;
  notes: PersonalDecisionNote[];
  onSave: (body: string, noteId?: string) => boolean;
  onDelete: (note: PersonalDecisionNote) => void;
}) {
  const [draft, setDraft] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  function startEdit(note: PersonalDecisionNote) {
    setDraft(note.body);
    setEditingNoteId(note.id);
    setAdding(false);
  }

  function startAdd() {
    setDraft('');
    setEditingNoteId(null);
    setAdding(true);
  }

  function cancel() {
    setDraft('');
    setEditingNoteId(null);
    setAdding(false);
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (onSave(draft, editingNoteId ?? undefined)) cancel();
  }

  return (
    <section className="rounded-lg border border-violet-500/20 bg-violet-500/[0.035] p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-violet-200">Personal notes</h4>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Browser-local only; separate from the recovered decision and its evidence.
          </p>
        </div>
        {!adding && editingNoteId === null && (
          <button
            type="button"
            onClick={startAdd}
            className="inline-flex items-center gap-1 rounded-md border border-violet-400/25 px-2.5 py-1.5 text-[10px] font-medium text-violet-200 hover:bg-violet-500/10"
          >
            <Plus className="h-3 w-3" /> Add note
          </button>
        )}
      </div>

      <div className="space-y-2">
        {notes.map((note) => (
          <article key={note.id} className="rounded-md border border-[#343044] bg-[#100F18] p-3">
            {editingNoteId === note.id ? (
              <form onSubmit={submit} className="space-y-2">
                <label htmlFor={`note-${note.id}`} className="sr-only">
                  Edit personal note
                </label>
                <textarea
                  id={`note-${note.id}`}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  rows={3}
                  className="w-full resize-y rounded-md border border-[#343044] bg-[#0B0D12] p-2 text-xs leading-5 text-slate-200 focus:border-violet-400/60 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={cancel}
                    className="rounded px-2.5 py-1.5 text-[10px] text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded bg-violet-600 px-3 py-1.5 text-[10px] font-medium text-white hover:bg-violet-500"
                  >
                    Save changes
                  </button>
                </div>
              </form>
            ) : (
              <>
                <p className="whitespace-pre-wrap break-words text-xs leading-5 text-slate-200">
                  {note.body}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <time dateTime={note.updatedAt} className="text-[10px] text-slate-500">
                    Updated {new Date(note.updatedAt).toLocaleString()}
                  </time>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => startEdit(note)}
                      className="rounded px-2 py-1 text-[10px] text-violet-300 hover:bg-violet-500/10"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(note)}
                      className="rounded px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/10"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </>
            )}
          </article>
        ))}
        {notes.length === 0 && !adding && (
          <p className="text-[11px] text-slate-500">No personal notes for this decision yet.</p>
        )}
      </div>

      {adding && (
        <form onSubmit={submit} className="mt-2 space-y-2">
          <label htmlFor={`new-note-${decisionId}`} className="sr-only">
            New personal note
          </label>
          <textarea
            id={`new-note-${decisionId}`}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={3}
            placeholder="Write a private note about this decision..."
            className="w-full resize-y rounded-md border border-[#343044] bg-[#0B0D12] p-2 text-xs leading-5 text-slate-200 placeholder:text-slate-600 focus:border-violet-400/60 focus:outline-none"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancel}
              className="rounded px-2.5 py-1.5 text-[10px] text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-violet-600 px-3 py-1.5 text-[10px] font-medium text-white hover:bg-violet-500"
            >
              Save note
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function MyWorkspacePage() {
  const router = useRouter();
  const { data, error: storageError, isLoading: storageLoading, update } = useWorkspaceData();
  const [details, setDetails] = useState<Record<number, DecisionDetail>>({});
  const [detailErrors, setDetailErrors] = useState<Record<number, string>>({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [collectionName, setCollectionName] = useState('');
  const [showCollectionForm, setShowCollectionForm] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const lookupIds = useMemo(() => {
    if (!data) return [];
    return [
      ...new Set([
        ...data.savedDecisionIds,
        ...data.recentlyViewed.slice(0, MAX_RECENT).map((item) => item.decisionId),
        ...data.notes.map((note) => note.decisionId),
      ]),
    ];
  }, [data]);
  const lookupKey = data ? lookupIds.join(',') : null;

  useEffect(() => {
    if (!data || lookupKey === null) return;
    let active = true;
    setDetails({});
    setDetailErrors({});

    if (process.env.NEXT_PUBLIC_API_MODE === 'mock') {
      setDetailErrors(
        Object.fromEntries(
          lookupIds.map((id) => [id, 'Decision data is unavailable in mock fixture mode.']),
        ),
      );
      return () => {
        active = false;
      };
    }

    Promise.all(
      lookupIds.map(async (id) => {
        try {
          const detail = await api.getDecision(id);
          if (active) setDetails((current) => ({ ...current, [id]: detail }));
        } catch (fetchError) {
          if (active) {
            setDetailErrors((current) => ({
              ...current,
              [id]: fetchError instanceof Error ? fetchError.message : 'Failed to load decision.',
            }));
          }
        }
      }),
    );

    return () => {
      active = false;
    };
  }, [lookupKey]);

  function announce(message: string) {
    setNotice(message);
    setActionError('');
  }

  function performUpdate(change: Parameters<typeof update>[0], successMessage: string): boolean {
    try {
      update(change);
      announce(successMessage);
      return true;
    } catch (updateError) {
      setActionError(
        updateError instanceof Error ? updateError.message : 'Could not update browser-local data.',
      );
      return false;
    }
  }

  function handleCreateCollection(event: React.FormEvent) {
    event.preventDefault();
    if (!data) return;
    const created = performUpdate(
      (current) => createCollection(current, collectionName),
      `Collection "${collectionName.trim()}" created.`,
    );
    if (created) {
      setCollectionName('');
      setShowCollectionForm(false);
    }
  }

  function handleRemoveSaved(decision: DecisionDetail) {
    if (
      !window.confirm(`Remove "${decision.title}" from My Workspace? Personal notes will be kept.`)
    ) {
      return;
    }
    performUpdate(
      (current) => removeSavedDecision(current, decision.id),
      'Decision removed from saved items. Personal notes were kept.',
    );
  }

  function handleDeleteCollection(id: string, name: string) {
    if (
      !window.confirm(`Delete the "${name}" collection? Saved decisions and notes will be kept.`)
    ) {
      return;
    }
    if (
      performUpdate((current) => deleteCollection(current, id), `Collection "${name}" deleted.`)
    ) {
      if (collectionFilter === id) setCollectionFilter('all');
    }
  }

  function handleSaveNote(decisionId: number, body: string, noteId?: string): boolean {
    if (!data) return false;
    return performUpdate(
      (current) =>
        noteId
          ? editPersonalNote(current, noteId, body)
          : addPersonalNote(current, decisionId, body),
      noteId ? 'Personal note updated.' : 'Personal note saved locally.',
    );
  }

  function handleDeleteNote(note: PersonalDecisionNote) {
    if (!window.confirm('Delete this personal note? This cannot be undone.')) return;
    performUpdate((current) => deletePersonalNote(current, note.id), 'Personal note deleted.');
  }

  function handleCollectionMembership(collectionId: string, decisionId: number, included: boolean) {
    performUpdate(
      (current) => setCollectionMembership(current, collectionId, decisionId, included),
      included ? 'Decision added to collection.' : 'Decision removed from collection.',
    );
  }

  function exportWorkspace(format: 'json' | 'md') {
    if (!data) return;
    const savedDetails = data.savedDecisionIds
      .map((id) => details[id])
      .filter((decision): decision is DecisionDetail => !!decision);
    if (savedDetails.length !== data.savedDecisionIds.length) {
      setActionError('Export is unavailable until all saved decision details load successfully.');
      return;
    }
    if (format === 'json') {
      downloadFile(
        JSON.stringify(buildWorkspaceJson(savedDetails, data.notes), null, 2),
        'my-workspace.json',
        'application/json',
      );
    } else {
      downloadFile(
        buildWorkspaceMarkdown(savedDetails, data.notes),
        'my-workspace.md',
        'text/markdown;charset=utf-8',
      );
    }
    announce(`Saved decisions exported as ${format.toUpperCase()}.`);
  }

  const savedIds = data?.savedDecisionIds ?? [];
  const visibleSavedIds = savedIds.filter((id) => {
    if (collectionFilter !== 'all') {
      const collection = data?.collections.find((item) => item.id === collectionFilter);
      if (!collection?.decisionIds.includes(id)) return false;
    }
    const decision = details[id];
    if (!decision) return !search.trim() && statusFilter === 'all';
    if (statusFilter !== 'all' && decision.status !== statusFilter) return false;
    const query = search.trim().toLowerCase();
    return (
      !query ||
      decision.title.toLowerCase().includes(query) ||
      decision.summary.toLowerCase().includes(query) ||
      decision.sourceTitle.toLowerCase().includes(query) ||
      decision.files.some((file) => file.path.toLowerCase().includes(query)) ||
      decision.alternatives.some(
        (alternative) =>
          alternative.name.toLowerCase().includes(query) ||
          alternative.description.toLowerCase().includes(query) ||
          (alternative.reason?.toLowerCase().includes(query) ?? false),
      )
    );
  });
  const recentItems = (data?.recentlyViewed ?? []).slice(0, MAX_RECENT);
  const noteOnlyIds = [...new Set((data?.notes ?? []).map((note) => note.decisionId))].filter(
    (id) => !savedIds.includes(id),
  );
  const exportReady = savedIds.length > 0 && savedIds.every((id) => !!details[id]) && !storageError;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-100">My Workspace</h1>
            <span className="rounded-md border border-amber-500/25 bg-amber-500/5 px-2 py-1 text-[10px] font-medium text-amber-200">
              Browser-local · not synchronized
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Organize saved engineering decisions and your private notes. Decision details remain
            sourced from DecisionVault APIs; personal workspace data stays in this browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportWorkspace('json')}
            disabled={!exportReady}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#343B4B] px-3 text-xs text-slate-200 hover:border-indigo-400/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => exportWorkspace('md')}
            disabled={!exportReady}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#343B4B] px-3 text-xs text-slate-200 hover:border-indigo-400/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export Markdown
          </button>
        </div>
      </header>

      {process.env.NEXT_PUBLIC_API_MODE === 'mock' && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-200">
          Mock fixtures cannot be saved or recorded as visits. Existing browser-local collections
          and notes remain available, but API-backed decision details and exports require live mode.
        </div>
      )}
      {storageError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-200"
        >
          Browser-local workspace could not be loaded: {storageError}
        </div>
      )}
      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-200"
        >
          {actionError}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs text-emerald-200"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss notification"
            className="text-emerald-300 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      <section className="rounded-xl border border-[#272C38] bg-[#11141B] p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label
                htmlFor="workspace-search"
                className="mb-1.5 block text-[11px] font-medium text-slate-400"
              >
                Search saved decisions
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  id="workspace-search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Title, summary, file..."
                  className="h-9 w-full rounded-md border border-[#272C38] bg-[#0B0D12] pl-9 pr-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-400/60 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="workspace-status"
                className="mb-1.5 block text-[11px] font-medium text-slate-400"
              >
                Decision status
              </label>
              <select
                id="workspace-status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-9 w-full rounded-md border border-[#272C38] bg-[#0B0D12] px-3 text-xs text-slate-200 focus:border-indigo-400/60 focus:outline-none"
              >
                <option value="all">All statuses</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="unresolved">Unresolved</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="workspace-collection"
                className="mb-1.5 block text-[11px] font-medium text-slate-400"
              >
                Collection
              </label>
              <select
                id="workspace-collection"
                value={collectionFilter}
                onChange={(event) => setCollectionFilter(event.target.value)}
                className="h-9 w-full rounded-md border border-[#272C38] bg-[#0B0D12] px-3 text-xs text-slate-200 focus:border-indigo-400/60 focus:outline-none"
              >
                <option value="all">All saved decisions</option>
                {data?.collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowCollectionForm((shown) => !shown)}
            disabled={!data}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-indigo-400/30 bg-indigo-500/10 px-3 text-xs font-medium text-indigo-100 hover:bg-indigo-500/20 disabled:opacity-40"
          >
            <Folder className="h-3.5 w-3.5" />
            New collection
          </button>
        </div>
        {showCollectionForm && (
          <form onSubmit={handleCreateCollection} className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="new-collection-name" className="sr-only">
              Collection name
            </label>
            <input
              id="new-collection-name"
              value={collectionName}
              onChange={(event) => setCollectionName(event.target.value)}
              placeholder="e.g. Database migrations"
              maxLength={80}
              autoFocus
              className="h-9 min-w-0 flex-1 rounded-md border border-[#343B4B] bg-[#0B0D12] px-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-400/60 focus:outline-none"
            />
            <button
              type="submit"
              className="h-9 rounded-md bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-500"
            >
              Create collection
            </button>
            <button
              type="button"
              onClick={() => setShowCollectionForm(false)}
              className="h-9 rounded-md px-3 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </form>
        )}
      </section>

      <section aria-labelledby="saved-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="saved-heading" className="text-base font-semibold text-slate-100">
              Saved decisions{' '}
              <span className="font-mono text-xs text-slate-500">{savedIds.length}</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Bookmark decisions from Explorer or their detail pages.
            </p>
          </div>
          <span className="text-[10px] text-slate-500">Details loaded from the decision API</span>
        </div>

        {storageLoading ? (
          <div className="rounded-lg border border-[#272C38] bg-[#11141B] p-8 text-center text-xs text-slate-500">
            Loading browser-local workspace...
          </div>
        ) : storageError ? (
          <EmptyState
            title="Workspace unavailable"
            description="Resolve the browser-local storage error above before changing or exporting workspace data."
          />
        ) : visibleSavedIds.length === 0 ? (
          <EmptyState
            icon="☆"
            title={savedIds.length === 0 ? 'No saved decisions yet' : 'No saved decisions match'}
            description={
              savedIds.length === 0
                ? 'Save recovered decisions from Decision Explorer or a decision detail page. They will appear here using API-backed details.'
                : 'Try changing your search, status, or collection filter.'
            }
            action={
              savedIds.length === 0
                ? {
                    label: 'Browse Decision Explorer',
                    onClick: () => router.push('/decisions'),
                  }
                : undefined
            }
          />
        ) : (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            {visibleSavedIds.map((id) => {
              const decision = details[id];
              const notes = data?.notes.filter((note) => note.decisionId === id) ?? [];
              return (
                <article
                  key={id}
                  className="min-w-0 space-y-4 rounded-xl border border-[#272C38] bg-[#11141B] p-4 sm:p-5"
                >
                  {decision ? (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="mb-2 flex flex-wrap items-center gap-2">
                            <StatusBadge status={decision.status} />
                            <span className="font-mono text-[10px] text-slate-500">
                              #{decision.id}
                            </span>
                          </div>
                          <Link
                            href={`/decisions/${decision.id}`}
                            className="text-sm font-semibold leading-5 text-slate-100 hover:text-indigo-200"
                          >
                            {decision.title}
                          </Link>
                          <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-slate-400">
                            {decision.summary}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveSaved(decision)}
                          aria-label={`Remove ${decision.title} from saved decisions`}
                          className="shrink-0 rounded-md p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
                          title="Remove saved decision"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-md border border-[#272C38] bg-[#0B0D12]/60 p-3">
                          <span className="text-[10px] text-slate-500">Confidence</span>
                          <p className="mt-1 font-mono text-xs text-slate-200">
                            {Math.round(decision.confidence * 100)}%
                          </p>
                        </div>
                        <div className="rounded-md border border-[#272C38] bg-[#0B0D12]/60 p-3">
                          <span className="text-[10px] text-slate-500">Evidence verified</span>
                          <p className="mt-1 font-mono text-xs text-slate-200">
                            {Math.round(decision.verifiedRatio * 100)}%
                          </p>
                        </div>
                      </div>

                      {data && data.collections.length > 0 && (
                        <fieldset>
                          <legend className="mb-2 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                            Collections
                          </legend>
                          <div className="flex flex-wrap gap-x-4 gap-y-2">
                            {data.collections.map((collection) => (
                              <label
                                key={collection.id}
                                className="inline-flex items-center gap-1.5 text-[11px] text-slate-300"
                              >
                                <input
                                  type="checkbox"
                                  checked={collection.decisionIds.includes(id)}
                                  onChange={(event) =>
                                    handleCollectionMembership(
                                      collection.id,
                                      id,
                                      event.target.checked,
                                    )
                                  }
                                  className="accent-indigo-500"
                                />
                                {collection.name}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      )}

                      {decision.sourceUrl && (
                        <a
                          href={decision.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-indigo-200"
                        >
                          {decision.sourceTitle} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <PersonalNotesEditor
                        decisionId={id}
                        notes={notes}
                        onSave={(body, noteId) => handleSaveNote(id, body, noteId)}
                        onDelete={handleDeleteNote}
                      />
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="font-mono text-[10px] text-slate-500">Saved decision #{id}</p>
                      <p
                        role={detailErrors[id] ? 'alert' : undefined}
                        className="text-xs text-slate-400"
                      >
                        {detailErrors[id]
                          ? `Could not load this saved record: ${detailErrors[id]}`
                          : 'Loading recovered decision...'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(`Remove unavailable decision #${id} from My Workspace?`)
                          ) {
                            performUpdate(
                              (current) => removeSavedDecision(current, id),
                              'Saved decision removed.',
                            );
                          }
                        }}
                        className="rounded-md border border-rose-500/25 px-2.5 py-1.5 text-[10px] text-rose-300 hover:bg-rose-500/10"
                      >
                        Remove saved record
                      </button>
                      <PersonalNotesEditor
                        decisionId={id}
                        notes={notes}
                        onSave={(body, noteId) => handleSaveNote(id, body, noteId)}
                        onDelete={handleDeleteNote}
                      />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {data?.collections.length ? (
          <div className="flex flex-wrap gap-2">
            {data.collections.map((collection) => (
              <span
                key={collection.id}
                className="inline-flex items-center gap-2 rounded-md border border-[#343B4B] bg-[#11141B] px-2.5 py-1.5 text-[10px] text-slate-300"
              >
                <Folder className="h-3 w-3 text-indigo-300" />
                {collection.name}{' '}
                <span className="font-mono text-slate-500">{collection.decisionIds.length}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteCollection(collection.id, collection.name)}
                  aria-label={`Delete ${collection.name} collection`}
                  className="ml-1 text-slate-500 hover:text-rose-300"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </section>

      <section aria-labelledby="recent-heading" className="space-y-3">
        <div>
          <h2 id="recent-heading" className="text-base font-semibold text-slate-100">
            Recently viewed{' '}
            <span className="font-mono text-xs text-slate-500">{recentItems.length}</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Recorded when a decision detail page successfully loads in this browser.
          </p>
        </div>
        {recentItems.length === 0 ? (
          <EmptyState
            icon="◷"
            title="No recent decision views"
            description="Open a recovered decision's detail page to record a real visit here. Search results and mock fixtures are not recorded."
            action={{
              label: 'Browse Decision Explorer',
              onClick: () => router.push('/decisions'),
            }}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {recentItems.map((item) => {
              const decision = details[item.decisionId];
              return (
                <article
                  key={item.decisionId}
                  className="rounded-lg border border-[#272C38] bg-[#11141B] p-4"
                >
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] text-slate-500">
                    <Clock3 className="h-3 w-3" />
                    <time dateTime={item.viewedAt}>{new Date(item.viewedAt).toLocaleString()}</time>
                  </div>
                  {decision ? (
                    <Link
                      href={`/decisions/${decision.id}`}
                      className="text-xs font-medium leading-5 text-slate-200 hover:text-indigo-200"
                    >
                      {decision.title}
                    </Link>
                  ) : (
                    <p className="text-xs text-slate-400">
                      {detailErrors[item.decisionId]
                        ? `Decision #${item.decisionId} is unavailable.`
                        : `Loading decision #${item.decisionId}...`}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {noteOnlyIds.length > 0 && (
        <section aria-labelledby="unfiled-notes-heading" className="space-y-3">
          <div>
            <h2 id="unfiled-notes-heading" className="text-base font-semibold text-slate-100">
              Notes for unsaved decisions
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Notes are retained separately when a decision is removed from saved items.
            </p>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {noteOnlyIds.map((id) => (
              <article
                key={id}
                className="space-y-3 rounded-xl border border-[#272C38] bg-[#11141B] p-4"
              >
                {details[id] ? (
                  <>
                    <Link
                      href={`/decisions/${id}`}
                      className="text-xs font-semibold text-slate-200 hover:text-indigo-200"
                    >
                      {details[id].title}
                    </Link>
                    <PersonalNotesEditor
                      decisionId={id}
                      notes={data?.notes.filter((note) => note.decisionId === id) ?? []}
                      onSave={(body, noteId) => handleSaveNote(id, body, noteId)}
                      onDelete={handleDeleteNote}
                    />
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-400">
                      {detailErrors[id]
                        ? `Notes for decision #${id}; source record unavailable: ${detailErrors[id]}`
                        : `Loading decision #${id}...`}
                    </p>
                    <PersonalNotesEditor
                      decisionId={id}
                      notes={data?.notes.filter((note) => note.decisionId === id) ?? []}
                      onSave={(body, noteId) => handleSaveNote(id, body, noteId)}
                      onDelete={handleDeleteNote}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
