'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, Search } from 'lucide-react';
import { ApiStatusBadge } from './ApiStatusBadge';
import { api } from '../../lib/api';
import type { Repository } from '@decisionvault/shared/api';

interface AppHeaderProps {
  onToggleSidebar: () => void;
  selectedRepoId?: number | null;
  onSelectRepo?: (repoId: number | null) => void;
}

const labels: Record<string, string> = {
  '/': 'Overview',
  '/workspace': 'My Workspace',
  '/repositories': 'Repositories',
  '/import': 'Import Repository',
  '/decisions': 'Decision Explorer',
  '/compare': 'Decision Comparison',
  '/adr-studio': 'ADR Studio',
  '/timeline': 'Decision Timeline',
  '/evidence': 'Evidence Ledger',
  '/relationships': 'Relationships',
  '/code': 'Code Map',
  '/sandbox': 'Proposal Sandbox',
  '/prior-art': 'PR Simulation',
  '/radar': 'Reopen Radar',
  '/ask': 'Ask Assistant',
  '/benchmark': 'Benchmarks',
  '/status': 'System Status',
};

export function AppHeader({ onToggleSidebar, selectedRepoId, onSelectRepo }: AppHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoadingRepos(true);
    api
      .getRepositories()
      .then((res) => mounted && setRepositories(res.items))
      .catch(() => mounted && setRepositories([]))
      .finally(() => mounted && setLoadingRepos(false));
    return () => {
      mounted = false;
    };
  }, []);

  const baseLabel =
    Object.entries(labels).find(([path]) => path !== '/' && pathname.startsWith(path))?.[1] ||
    'Overview';

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/decisions?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center gap-3 border-b border-[#272C38] bg-[#0B0D12]/95 px-4 backdrop-blur md:px-6">
      <button
        onClick={onToggleSidebar}
        className="rounded-md p-2 text-slate-400 hover:bg-[#181C25] hover:text-slate-100 md:hidden"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <nav
        className="hidden min-w-[150px] items-center gap-2 text-xs lg:flex"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="text-slate-500 hover:text-slate-300">
          Workspace
        </Link>
        <span className="text-slate-700">/</span>
        <span className="font-medium text-slate-200">{baseLabel}</span>
      </nav>

      <form onSubmit={submitSearch} className="relative mx-auto w-full max-w-[420px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search decisions..."
          aria-label="Global decision search"
          className="h-9 w-full rounded-md border border-[#272C38] bg-[#11141B] pl-9 pr-16 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500/60 focus:outline-none"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-[#272C38] px-1.5 py-0.5 font-mono text-[9px] text-slate-600">
          Enter
        </kbd>
      </form>

      <select
        value={selectedRepoId ?? ''}
        onChange={(event) => onSelectRepo?.(event.target.value ? Number(event.target.value) : null)}
        className="hidden h-9 max-w-[180px] rounded-md border border-[#272C38] bg-[#11141B] px-3 text-xs text-slate-300 focus:border-indigo-500/60 focus:outline-none sm:block"
        aria-label="Repository"
      >
        <option value="">All repositories</option>
        {repositories.map((repo) => (
          <option key={repo.id} value={repo.id}>
            {repo.fullName}
          </option>
        ))}
        {!loadingRepos && repositories.length === 0 && (
          <option value="" disabled>
            No repositories
          </option>
        )}
      </select>

      <ApiStatusBadge />
    </header>
  );
}
