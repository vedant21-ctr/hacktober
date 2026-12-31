'use client';

import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Database, FileCode2, GitPullRequest, Search } from 'lucide-react';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { OverviewResponse } from '@decisionvault/shared/api';
import { api, ApiNotImplementedError } from '../../lib/api';

export function OverviewClient() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [fixturePreview, setFixturePreview] = useState(false);

  async function load(preview = false) {
    setLoading(true);
    setError(null);
    if (preview) {
      setData(api.fixtures.overview());
      setFixturePreview(true);
      setLoading(false);
      return;
    }
    try {
      setData(await api.getOverview());
      setFixturePreview(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load overview'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-[#272C38] bg-[#181C25]" />;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-rose-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Unable to load overview</h2>
            <p className="mt-1 text-xs text-slate-400">{error.message}</p>
            <div className="mt-4 flex gap-2">
              <button onClick={() => void load()} className="rounded-md bg-indigo-500 px-3 py-2 text-xs font-semibold text-white">Retry</button>
              {error instanceof ApiNotImplementedError && (
                <button onClick={() => void load(true)} className="rounded-md border border-amber-500/30 px-3 py-2 text-xs text-amber-300">Preview contract sample</button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const statusData = [
    { name: 'Accepted', value: data.counts.byStatus.accepted, fill: '#10B981' },
    { name: 'Rejected', value: data.counts.byStatus.rejected, fill: '#EF4444' },
    { name: 'Unresolved', value: data.counts.byStatus.unresolved, fill: '#F59E0B' },
  ];
  const fileData = data.topFiles.map((item) => ({ path: item.path.split('/').pop() || item.path, decisions: item.decisionCount }));
  const metrics = [
    { label: 'Recovered decisions', value: data.counts.decisions, note: `${statusData[0].value} accepted`, icon: Database },
    { label: 'Sources processed', value: data.counts.sources, note: 'Indexed discussions', icon: FileCode2 },
    { label: 'Require review', value: data.attention.length, note: 'Attention queue', icon: AlertTriangle, warn: true },
    { label: 'Unverified claims', value: data.counts.unverifiedClaims, note: 'Not evidence locked', icon: ShieldIcon },
  ];

  return (
    <div className="space-y-5">
      {fixturePreview && (
        <div className="flex items-center justify-between rounded-lg border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200">
          <span>Contract fixture preview — this is sample data, not live repository metrics.</span>
          <button onClick={() => void load()} className="font-semibold text-amber-300 hover:text-amber-100">Exit preview</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.label} className="rounded-xl border border-[#272C38] bg-[#181C25] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{metric.label}</span>
                <span className={`grid h-8 w-8 place-items-center rounded-md ${metric.warn ? 'bg-amber-500/10 text-amber-400' : 'bg-indigo-500/10 text-indigo-300'}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 font-mono text-3xl font-semibold text-slate-100">{metric.value}</div>
              <p className="mt-1 text-[11px] text-slate-500">{metric.note}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section className="rounded-xl border border-[#272C38] bg-[#181C25] p-5 xl:col-span-5">
          <div className="mb-5">
            <h2 className="text-sm font-semibold text-slate-100">Decision outcomes</h2>
            <p className="mt-1 text-xs text-slate-500">Live status distribution</p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {statusData.map((item) => (
              <div key={item.name} className="rounded-lg border border-[#272C38] bg-[#11141B] p-3 text-center">
                <span className="block h-1 w-8 mx-auto rounded" style={{ background: item.fill }} />
                <strong className="mt-2 block font-mono text-xl text-slate-100">{item.value}</strong>
                <span className="text-[10px] text-slate-500">{item.name}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[#272C38] bg-[#181C25] p-5 xl:col-span-7">
          <div className="mb-2">
            <h2 className="text-sm font-semibold text-slate-100">Most discussed code files</h2>
            <p className="mt-1 text-xs text-slate-500">Files linked to recovered decisions</p>
          </div>
          {fileData.length ? (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={fileData} layout="vertical" margin={{ left: 12, right: 12 }}>
                  <CartesianGrid stroke="#272C38" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="path" width={120} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#202532' }} contentStyle={{ background: '#11141B', border: '1px solid #272C38', borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="decisions" fill="#6366F1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="grid h-[220px] place-items-center text-xs text-slate-500">No file mappings yet</div>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-[#272C38] bg-[#181C25] p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Decision review queue</h2>
            <p className="mt-1 text-xs text-slate-500">Recovered items with low confidence or verification gaps</p>
          </div>
          <Link href="/decisions" className="flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-indigo-200">View all <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
        {data.attention.length ? (
          <div className="divide-y divide-[#272C38]">
            {data.attention.slice(0, 5).map((item) => (
              <Link key={item.id} href={`/decisions/${item.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-indigo-200">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-200">#{item.id} · {item.title}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{item.status} · {Math.round(item.confidence * 100)}% confidence</p>
                </div>
                <ArrowRight className="h-4 w-4 flex-none text-slate-600" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#272C38] py-8 text-center text-xs text-slate-500">No decisions require review</div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          { title: 'Import repository', text: 'Collect and extract discussions', href: '/import', icon: GitPullRequest },
          { title: 'Explore decisions', text: 'Search recovered engineering memory', href: '/decisions', icon: Search },
          { title: 'Analyze proposal', text: 'Check against historical conflict', href: '/sandbox', icon: Database },
        ].map((action) => (
          <Link key={action.href} href={action.href} className="flex items-center gap-3 rounded-xl border border-[#272C38] bg-[#181C25] p-4 transition-colors hover:border-indigo-500/30">
            <span className="grid h-9 w-9 place-items-center rounded-md bg-indigo-500/10 text-indigo-300"><action.icon className="h-4 w-4" /></span>
            <span><strong className="block text-xs text-slate-200">{action.title}</strong><span className="mt-1 block text-[11px] text-slate-500">{action.text}</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>;
}
