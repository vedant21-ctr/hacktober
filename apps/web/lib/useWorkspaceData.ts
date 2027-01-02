'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  readWorkspaceData,
  updateWorkspaceData,
  WORKSPACE_STORAGE_KEY,
  WORKSPACE_UPDATED_EVENT,
  type WorkspaceData,
} from './workspace-store';

interface WorkspaceSnapshot {
  data: WorkspaceData | null;
  error: string | null;
}

export function useWorkspaceData() {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>({ data: null, error: null });

  const refresh = useCallback(() => {
    try {
      setSnapshot({ data: readWorkspaceData(), error: null });
    } catch (error) {
      setSnapshot({
        data: null,
        error: error instanceof Error ? error.message : 'Could not read browser-local workspace.',
      });
    }
  }, []);

  useEffect(() => {
    refresh();
    const handleStorage = (event: StorageEvent) => {
      if (event.key === WORKSPACE_STORAGE_KEY || event.key === null) refresh();
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(WORKSPACE_UPDATED_EVENT, refresh);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(WORKSPACE_UPDATED_EVENT, refresh);
    };
  }, [refresh]);

  const update = useCallback(
    (change: (current: WorkspaceData) => WorkspaceData) => updateWorkspaceData(change),
    [],
  );

  return {
    data: snapshot.data,
    error: snapshot.error,
    isLoading: snapshot.data === null && snapshot.error === null,
    update,
  };
}
