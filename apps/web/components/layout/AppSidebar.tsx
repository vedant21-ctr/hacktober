'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Archive,
  BookText,
  Braces,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Gauge,
  Import,
  LayoutDashboard,
  Network,
  Radar,
  Search,
  ShieldCheck,
  TestTube2,
  Timer,
  X,
  MessageSquareText,
  FolderKanban,
  Scale,
  Bookmark,
} from 'lucide-react';

interface AppSidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onClose: () => void;
  selectedRepoId?: number | null;
  onSelectRepo?: (repoId: number | null) => void;
}

const groups = [
  {
    label: 'Workspace',
    items: [
      { name: 'Overview', href: '/', icon: LayoutDashboard },
      { name: 'My Workspace', href: '/workspace', icon: Bookmark },
      { name: 'Repositories', href: '/repositories', icon: FolderKanban },
      { name: 'Import Repository', href: '/import', icon: Import },
    ],
  },
  {
    label: 'Decision Intelligence',
    items: [
      { name: 'Decision Explorer', href: '/decisions', icon: Search },
      { name: 'Decision Comparison', href: '/compare', icon: Scale },
      { name: 'ADR Studio', href: '/adr-studio', icon: BookText },
      { name: 'Decision Timeline', href: '/timeline', icon: Timer },
      { name: 'Evidence Ledger', href: '/evidence', icon: ShieldCheck },
      { name: 'Relationships', href: '/relationships', icon: Network },
    ],
  },
  {
    label: 'Engineering Tools',
    items: [
      { name: 'Code Map', href: '/code', icon: Braces },
      { name: 'Proposal Sandbox', href: '/sandbox', icon: Archive },
      { name: 'PR Simulation', href: '/prior-art', icon: GitBranch },
      { name: 'Reopen Radar', href: '/radar', icon: Radar },
      { name: 'Ask Assistant', href: '/ask', icon: MessageSquareText },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Benchmarks', href: '/benchmark', icon: TestTube2 },
      { name: 'System Status', href: '/status', icon: Gauge },
    ],
  },
];

export function AppSidebar({ isOpen, isCollapsed, onToggleCollapse, onClose }: AppSidebarProps) {
  const pathname = usePathname();
  const width = isCollapsed ? 'md:w-[72px]' : 'md:w-[248px]';

  const content = (
    <div className="flex h-full flex-col border-r border-[#272C38] bg-[#11141B]">
      <div className="flex h-16 items-center border-b border-[#272C38] px-4">
        <Link href="/" onClick={onClose} className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 flex-none place-items-center rounded-lg border border-indigo-400/30 bg-indigo-500/10 text-indigo-300">
            <Network className="h-5 w-5" />
          </span>
          {!isCollapsed && (
            <span className="min-w-0">
              <span className="block text-sm font-semibold tracking-tight text-slate-100">
                DecisionVault
              </span>
              <span className="block text-[10px] uppercase tracking-[0.16em] text-slate-500">
                Engineering Intel
              </span>
            </span>
          )}
        </Link>
        <button
          onClick={onClose}
          className="ml-auto rounded-md p-2 text-slate-400 md:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            {!isCollapsed && (
              <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                {group.label}
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    title={isCollapsed ? item.name : undefined}
                    className={`group flex h-9 items-center rounded-md border px-2.5 text-xs transition-colors ${
                      active
                        ? 'border-indigo-500/20 bg-indigo-500/10 text-indigo-200'
                        : 'border-transparent text-slate-400 hover:border-[#272C38] hover:bg-[#181C25] hover:text-slate-200'
                    } ${isCollapsed ? 'justify-center' : 'gap-3'}`}
                  >
                    <Icon
                      className={`h-4 w-4 flex-none ${active ? 'text-indigo-300' : 'text-slate-500 group-hover:text-slate-300'}`}
                    />
                    {!isCollapsed && <span className="truncate">{item.name}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[#272C38] p-3">
        <div
          className={`rounded-lg border border-[#272C38] bg-[#181C25] ${isCollapsed ? 'p-2' : 'p-3'}`}
        >
          <div
            className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            {!isCollapsed && (
              <span className="ml-2 mr-auto text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Local runtime
              </span>
            )}
            {!isCollapsed && <span className="font-mono text-[10px] text-emerald-400">READY</span>}
          </div>
          {!isCollapsed && (
            <p className="mt-2 truncate font-mono text-xs text-slate-200">gemma4:e4b</p>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className={`hidden flex-none transition-[width] duration-200 md:block ${width}`}>
        {content}
      </aside>
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            className="absolute inset-0 bg-black/70"
            onClick={onClose}
            aria-label="Close navigation overlay"
          />
          <aside className="relative h-full w-[248px]">{content}</aside>
        </div>
      )}
      <button
        onClick={onToggleCollapse}
        className="fixed bottom-4 left-[calc(var(--sidebar-width,248px)-12px)] z-40 hidden h-6 w-6 place-items-center rounded-full border border-[#272C38] bg-[#181C25] text-slate-400 hover:text-slate-100 md:grid"
        style={{ left: isCollapsed ? 60 : 236 }}
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {isCollapsed ? (
          <ChevronRight className="h-3.5 w-3.5" />
        ) : (
          <ChevronLeft className="h-3.5 w-3.5" />
        )}
      </button>
    </>
  );
}
