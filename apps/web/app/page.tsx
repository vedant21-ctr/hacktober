'use client';

import React from 'react';
import Link from 'next/link';
import { Import, Search } from 'lucide-react';
import { OverviewClient } from '../components/overview/OverviewClient';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Engineering intelligence
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-100 md:text-[28px]">Overview</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Recover, verify and monitor the decisions that shape your repositories.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/decisions" className="inline-flex h-9 items-center gap-2 rounded-md border border-[#272C38] bg-[#181C25] px-3 text-xs font-medium text-slate-300 hover:border-indigo-500/30 hover:text-slate-100">
            <Search className="h-3.5 w-3.5" /> Explore decisions
          </Link>
          <Link href="/import" className="inline-flex h-9 items-center gap-2 rounded-md bg-indigo-500 px-3 text-xs font-semibold text-white hover:bg-indigo-400">
            <Import className="h-3.5 w-3.5" /> Import repository
          </Link>
        </div>
      </div>
      <OverviewClient />
    </div>
  );
}
