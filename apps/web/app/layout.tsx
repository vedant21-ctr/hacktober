import type { Metadata } from 'next';
import React from 'react';
import './globals.css';
import { Shell } from '../components/layout/Shell';

export const metadata: Metadata = {
  title: 'DecisionVault — Engineering Decision Intelligence',
  description:
    'Engineering decision intelligence and knowledge recovery platform extracting technical decisions and verified evidence from discussions.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const isMockMode = process.env.NEXT_PUBLIC_API_MODE === 'mock';

  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen flex-col bg-[#0B0D12] font-sans text-slate-100 antialiased selection:bg-indigo-500/25 selection:text-indigo-100">
        {isMockMode && (
          <div
            data-testid="mock-data-banner"
            className="w-full bg-amber-500 text-slate-950 px-4 py-1.5 text-center text-xs font-bold uppercase tracking-wider shadow-sm z-50 font-mono"
          >
            MOCK DATA — Offline Contract Fixture Mode Active
          </div>
        )}
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
