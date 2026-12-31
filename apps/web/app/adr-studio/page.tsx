import React, { Suspense } from 'react';
import { AdrStudioWorkspace } from './AdrStudioWorkspace';

export default function AdrStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 animate-pulse rounded-xl border border-[#272C38] bg-[#181C25]" />
      }
    >
      <AdrStudioWorkspace />
    </Suspense>
  );
}
