'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Background, Controls, MarkerType, MiniMap, ReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { Repository, DecisionCard } from '@decisionvault/shared/api';
import { api } from '../../lib/api';
import { ArrowRight, Network, RotateCcw } from 'lucide-react';

export default function DecisionRelationshipsPage() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [repoId, setRepoId] = useState<number | null>(null);
  const [decisions, setDecisions] = useState<DecisionCard[]>([]);
  const [edges, setEdges] = useState<any[]>([]);
  const [selected, setSelected] = useState<DecisionCard | null>(null);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getRepositories().then((res) => {
      setRepositories(res.items);
      if (res.items[0]) setRepoId(res.items[0].id);
    }).catch(() => setRepositories([]));
  }, []);

  useEffect(() => {
    if (!repoId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api.getDecisions({ repoId, pageSize: 100 }).then(async (res) => {
      setDecisions(res.items);
      const nextEdges: any[] = [];
      for (const decision of res.items) {
        try {
          const rel = await api.getRelationships(decision.id);
          rel.items.forEach((item) => {
            if (filter === 'all' || item.type === filter) {
              nextEdges.push({
                id: `${decision.id}-${item.otherDecision.id}-${item.type}`,
                source: String(decision.id),
                target: String(item.otherDecision.id),
                label: item.type,
                markerEnd: { type: MarkerType.ArrowClosed, color: '#6366F1' },
                style: { stroke: '#6366F1', strokeWidth: 1.5 },
                labelStyle: { fill: '#94A3B8', fontSize: 10 },
                labelBgStyle: { fill: '#11141B', fillOpacity: 0.95 },
              });
            }
          });
        } catch {
          // Relationship data is optional; decisions remain available as nodes.
        }
      }
      setEdges(nextEdges);
      setSelected(res.items[0] || null);
    }).finally(() => setLoading(false));
  }, [repoId, filter]);

  const nodes = useMemo(() => decisions.map((decision, index) => ({
    id: String(decision.id),
    position: {
      x: 80 + (index % 4) * 210,
      y: 60 + Math.floor(index / 4) * 150,
    },
    data: { label: decision.title },
    style: {
      width: 180,
      borderRadius: 8,
      border: selected?.id === decision.id ? '1px solid #6366F1' : '1px solid #272C38',
      background: '#181C25',
      color: '#F1F5F9',
      fontSize: 12,
      padding: 10,
    },
  })), [decisions, selected]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100">Decision Relationships</h1>
          <p className="mt-2 text-sm text-slate-400">Trace architectural dependencies and superseding decisions.</p>
        </div>
        <div className="flex gap-2">
          <select value={repoId ?? ''} onChange={(e) => setRepoId(e.target.value ? Number(e.target.value) : null)} className="h-9 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs text-slate-300">
            {repositories.map((repo) => <option key={repo.id} value={repo.id}>{repo.fullName}</option>)}
          </select>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs text-slate-300">
            <option value="all">All relations</option>
            <option value="supersedes">Supersedes</option>
            <option value="contradicts">Contradicts</option>
            <option value="revisits">Revisits</option>
            <option value="supports">Supports</option>
          </select>
        </div>
      </div>

      <div className="grid min-h-[620px] grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
        <div className="relative overflow-hidden rounded-xl border border-[#272C38] bg-[#11141B]">
          {loading ? (
            <div className="grid h-full min-h-[620px] place-items-center text-xs text-slate-500">Loading relationship data...</div>
          ) : nodes.length ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              fitView
              minZoom={0.35}
              onNodeClick={(_, node) => setSelected(decisions.find((item) => String(item.id) === node.id) || null)}
            >
              <Background color="#272C38" gap={20} />
              <Controls />
              <MiniMap nodeColor="#272C38" maskColor="rgba(11,13,18,.75)" />
            </ReactFlow>
          ) : (
            <div className="grid h-full min-h-[620px] place-items-center">
              <div className="text-center text-xs text-slate-500"><Network className="mx-auto mb-3 h-6 w-6" />No decision nodes available</div>
            </div>
          )}
        </div>

        <aside className="rounded-xl border border-[#272C38] bg-[#181C25] p-4">
          {selected ? (
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[10px] text-indigo-300">DECISION #{selected.id}</span>
                <h2 className="mt-2 text-sm font-semibold leading-5 text-slate-100">{selected.title}</h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-md border border-[#272C38] bg-[#11141B] p-3"><span className="block text-[10px] text-slate-500">Status</span><strong className="mt-1 block text-xs text-slate-200">{selected.status}</strong></div>
                <div className="rounded-md border border-[#272C38] bg-[#11141B] p-3"><span className="block text-[10px] text-slate-500">Confidence</span><strong className="mt-1 block font-mono text-xs text-slate-200">{Math.round(selected.confidence * 100)}%</strong></div>
              </div>
              <p className="text-xs leading-5 text-slate-400">{selected.summary}</p>
              <Link href={`/decisions/${selected.id}`} className="flex h-9 items-center justify-center gap-2 rounded-md bg-indigo-500 text-xs font-semibold text-white hover:bg-indigo-400">
                Open dossier <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="grid h-full place-items-center text-xs text-slate-500"><RotateCcw className="mr-2 h-4 w-4" />Select a node</div>
          )}
        </aside>
      </div>
    </div>
  );
}
