'use client';

import React, { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useWorkspaceData } from '../../lib/useWorkspaceData';
import { removeSavedDecision, saveDecision } from '../../lib/workspace-store';

interface DecisionBookmarkButtonProps {
  decisionId: number;
  disabled?: boolean;
  compact?: boolean;
}

export function DecisionBookmarkButton({
  decisionId,
  disabled = false,
  compact = false,
}: DecisionBookmarkButtonProps) {
  const { data, error, isLoading, update } = useWorkspaceData();
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const saved = data?.savedDecisionIds.includes(decisionId) ?? false;
  const unavailableReason =
    process.env.NEXT_PUBLIC_API_MODE === 'mock'
      ? 'Saving is unavailable while mock fixture data is active.'
      : error;

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    if (!data || disabled || unavailableReason) return;
    if (saved && !window.confirm('Remove this decision from your browser-local My Workspace?')) {
      return;
    }
    try {
      update((current) =>
        saved ? removeSavedDecision(current, decisionId) : saveDecision(current, decisionId),
      );
      setNotice(
        saved ? 'Removed from browser-local My Workspace.' : 'Saved to browser-local My Workspace.',
      );
      setActionError(null);
    } catch {
      setActionError('Could not update this browser-local bookmark.');
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled || isLoading || !data || !!unavailableReason}
        aria-pressed={saved}
        aria-label={saved ? 'Remove bookmark' : 'Save decision to My Workspace'}
        title={unavailableReason || (saved ? 'Remove from My Workspace' : 'Save to My Workspace')}
        className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-[#343B4B] text-slate-300 transition-colors hover:border-indigo-400/40 hover:bg-indigo-500/10 hover:text-indigo-200 disabled:cursor-not-allowed disabled:opacity-50 ${
          compact ? 'h-8 px-2 text-[11px]' : 'h-9 px-3 text-xs'
        }`}
      >
        {saved ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
        {!compact && (saved ? 'Saved' : 'Save')}
      </button>
      {(unavailableReason || actionError) && (
        <span role="alert" className="mt-1 max-w-40 text-[10px] leading-4 text-rose-300">
          {actionError || unavailableReason}
        </span>
      )}
      {notice && (
        <span role="status" className="mt-1 text-[10px] leading-4 text-emerald-300">
          {notice}
        </span>
      )}
    </span>
  );
}
