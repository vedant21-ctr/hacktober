'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api, ApiNotImplementedError } from '../../../lib/api';
import type { DecisionDetail as DecisionDetailType } from '@decisionvault/shared/api';
import { StatusBadge, Badge } from '../../../components/ui/Badge';
import { ConfidenceMeter } from '../../../components/decisions/ConfidenceMeter';
import { AlternativesList } from '../../../components/decisions/AlternativesList';
import { EvidenceLedger } from '../../../components/decisions/EvidenceLedger';
import { CodeConnections } from '../../../components/decisions/CodeConnections';
import { TimelineTrail } from '../../../components/decisions/TimelineTrail';
import { Spinner } from '../../../components/ui/Spinner';
import { ErrorAlert } from '../../../components/ui/ErrorAlert';
import { DecisionBookmarkButton } from '../../../components/workspace/DecisionBookmarkButton';
import { recordDecisionView, updateWorkspaceData } from '../../../lib/workspace-store';

export default function DecisionDetailPage() {
  const params = useParams();
  const idStr = Array.isArray(params?.id) ? params.id[0] : (params?.id as string);
  const decisionId = Number(idStr);
  const hasValidDecisionId = Number.isSafeInteger(decisionId) && decisionId > 0;

  const [decision, setDecision] = useState<DecisionDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isNotImplemented, setIsNotImplemented] = useState(false);
  const [isFixturePreview, setIsFixturePreview] = useState(false);
  const [workspaceActivityError, setWorkspaceActivityError] = useState<string | null>(null);

  const loadDecision = async (previewFixture = false) => {
    setLoading(true);
    setError(null);
    setIsNotImplemented(false);

    if (!hasValidDecisionId) {
      setError(new Error('Decision ID must be a positive integer.'));
      setLoading(false);
      return;
    }

    if (previewFixture) {
      try {
        const fixture = api.fixtures.decisionDetail();
        setDecision(fixture);
        setIsFixturePreview(true);
      } catch (err) {
        setError(err instanceof Error ? err : new Error('Failed to load fixture'));
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const res = await api.getDecision(decisionId);
      setDecision(res);
      setIsFixturePreview(false);
      if (process.env.NEXT_PUBLIC_API_MODE !== 'mock') {
        try {
          updateWorkspaceData((current) => recordDecisionView(current, decisionId));
          setWorkspaceActivityError(null);
        } catch (err) {
          setWorkspaceActivityError(
            err instanceof Error ? err.message : 'Could not record browser-local recent activity.',
          );
        }
      }
    } catch (err) {
      if (err instanceof ApiNotImplementedError) {
        setIsNotImplemented(true);
      }
      setError(err instanceof Error ? err : new Error('Failed to load decision detail'));
      setDecision(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDecision();
  }, [decisionId, hasValidDecisionId]);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Back link */}
      <div>
        <Link
          href="/decisions"
          className="text-xs text-slate-400 hover:text-emerald-400 inline-flex items-center gap-1.5 transition-colors font-medium"
        >
          ← Back to Decision Explorer
        </Link>
      </div>

      {/* Prominent Sample Fixture Disclaimer Banner */}
      {isFixturePreview && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 font-semibold uppercase tracking-wider text-amber-300 text-[11px]">
              <span className="h-2 w-2 rounded-full bg-amber-400"></span>
              Sample Contract Fixture (Preview Mode — Not Live Data)
            </div>
            <button
              onClick={() => {
                setDecision(null);
                setIsFixturePreview(false);
                loadDecision(false);
              }}
              className="text-[11px] text-amber-300 hover:text-amber-100 underline transition-colors"
            >
              Exit preview &amp; check live backend
            </button>
          </div>
          <p className="text-[11px] text-amber-200/80 leading-relaxed font-sans">
            The backend endpoint{' '}
            <code className="text-amber-300 font-mono">GET /api/decisions/:id</code> returned{' '}
            <strong>HTTP 501 (Not Implemented)</strong>. The decision, alternatives, quotes, and
            code connections displayed below are static sample data from{' '}
            <code className="text-amber-300 font-mono">
              shared/fixtures/api/decision_detail.json
            </code>{' '}
            to demonstrate layout and Evidence Lock formatting. They do <strong>not</strong>{' '}
            represent verified results from a live repository.
          </p>
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" />
        </div>
      )}

      {/* Error state */}
      {error && !isFixturePreview && (
        <ErrorAlert
          error={error}
          isNotImplemented={isNotImplemented}
          onRetry={() => loadDecision(false)}
          onPreviewFixture={() => loadDecision(true)}
          title={
            isNotImplemented
              ? 'Decision Detail API In Development (Phase 2)'
              : 'Failed to Load Decision Detail'
          }
        />
      )}

      {/* Hero Content */}
      {decision && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="rounded-lg border border-slate-800/80 bg-[#0e1424]/75 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <StatusBadge status={decision.status} />
                <Badge variant={decision.lifecycle === 'active' ? 'active' : 'superseded'}>
                  Lifecycle: {decision.lifecycle}
                </Badge>
                {isFixturePreview && (
                  <span className="rounded bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-xs font-mono text-amber-300">
                    Sample Contract Fixture
                  </span>
                )}
                <span className="text-xs font-mono text-slate-500">Record ID #{decision.id}</span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <DecisionBookmarkButton
                  decisionId={decision.id}
                  disabled={isFixturePreview || process.env.NEXT_PUBLIC_API_MODE === 'mock'}
                />
                <Link
                  href={`/adr-studio?decisionId=${decision.id}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-200 transition-colors hover:border-indigo-400/50 hover:bg-indigo-500/15"
                >
                  Generate ADR
                </Link>
                {decision.sourceUrl && (
                  <a
                    href={decision.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 transition-colors hover:text-emerald-300"
                  >
                    <span>Discussion Source</span>
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                )}
              </div>
              {workspaceActivityError && (
                <p role="alert" className="text-xs text-rose-300">
                  Recent activity was not saved locally: {workspaceActivityError}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100">
                  {decision.title}
                </h1>
                {isFixturePreview && (
                  <span className="text-xs font-mono text-amber-400 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded">
                    [Preview Data]
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed max-w-3xl">
                {decision.summary}
              </p>
            </div>

            <div className="text-xs text-slate-400 flex items-center gap-2 pt-1 border-t border-slate-800/60">
              <span className="text-slate-500">Source Thread:</span>
              <span className="text-slate-300 font-medium">{decision.sourceTitle}</span>
            </div>
          </div>

          {/* Confidence Meter Card */}
          <ConfidenceMeter
            confidence={decision.confidence}
            parts={decision.confidenceParts}
            isSampleData={isFixturePreview}
          />

          {/* Section 1: Decision Evidence */}
          {decision.decisionEvidence && decision.decisionEvidence.length > 0 && (
            <div className="rounded-lg border border-slate-800/80 bg-[#0e1424]/75 p-6 space-y-4">
              <EvidenceLedger
                evidenceList={decision.decisionEvidence}
                title="Accepted Decision Evidence"
                isSampleData={isFixturePreview}
              />
            </div>
          )}

          {/* Section 2: Accepted vs Rejected Alternatives */}
          <div className="rounded-lg border border-slate-800/80 bg-[#0e1424]/75 p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800/60 pb-3">
              <h3 className="text-base font-bold text-slate-100">
                Alternatives &amp; Rejection Analysis
              </h3>
              {isFixturePreview && (
                <span className="text-xs font-mono text-amber-400/80">
                  (Sample Alternative Records)
                </span>
              )}
            </div>
            <AlternativesList
              alternatives={decision.alternatives}
              isSampleData={isFixturePreview}
            />
          </div>

          {/* Section 3: Code Connections */}
          <div className="rounded-lg border border-slate-800/80 bg-[#0e1424]/75 p-6 space-y-4">
            <CodeConnections files={decision.files} isSampleData={isFixturePreview} />
          </div>

          {/* Section 4: Timeline & Events */}
          {decision.events && decision.events.length > 0 && (
            <div className="rounded-lg border border-slate-800/80 bg-[#0e1424]/75 p-6 space-y-4">
              <TimelineTrail events={decision.events} />
            </div>
          )}

          {/* Section 5: Relationships */}
          {decision.relationships && decision.relationships.length > 0 && (
            <div className="rounded-lg border border-slate-800/80 bg-[#0e1424]/75 p-6 space-y-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 font-mono">
                Related Historical Decisions ({decision.relationships.length})
              </h4>
              <div className="space-y-2">
                {decision.relationships.map((rel, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3 rounded-md border border-slate-800 bg-[#080c14]/80 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="tech">{rel.type}</Badge>
                      <span className="text-slate-300 font-mono">
                        Target Decision #{rel.otherId}
                      </span>
                    </div>
                    <Link
                      href={`/decisions/${rel.otherId}`}
                      className="text-emerald-400 hover:text-emerald-300 font-medium"
                    >
                      Inspect →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
