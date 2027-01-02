export interface WorkspaceCollection {
  id: string;
  name: string;
  decisionIds: number[];
  createdAt: string;
}

export interface PersonalDecisionNote {
  id: string;
  decisionId: number;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecentlyViewedDecision {
  decisionId: number;
  viewedAt: string;
}

export interface WorkspaceData {
  version: 1;
  savedDecisionIds: number[];
  collections: WorkspaceCollection[];
  notes: PersonalDecisionNote[];
  recentlyViewed: RecentlyViewedDecision[];
}

export const WORKSPACE_STORAGE_KEY = 'decisionvault.my-workspace.v1';
export const WORKSPACE_UPDATED_EVENT = 'decisionvault:workspace-updated';

export function emptyWorkspaceData(): WorkspaceData {
  return {
    version: 1,
    savedDecisionIds: [],
    collections: [],
    notes: [],
    recentlyViewed: [],
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isWorkspaceCollection(value: unknown): value is WorkspaceCollection {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    Array.isArray(value.decisionIds) &&
    value.decisionIds.every(isPositiveInteger) &&
    isValidDate(value.createdAt)
  );
}

function isPersonalDecisionNote(value: unknown): value is PersonalDecisionNote {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    isPositiveInteger(value.decisionId) &&
    typeof value.body === 'string' &&
    value.body.trim().length > 0 &&
    isValidDate(value.createdAt) &&
    isValidDate(value.updatedAt)
  );
}

function isRecentlyViewedDecision(value: unknown): value is RecentlyViewedDecision {
  return isRecord(value) && isPositiveInteger(value.decisionId) && isValidDate(value.viewedAt);
}

function isWorkspaceData(value: unknown): value is WorkspaceData {
  return (
    isRecord(value) &&
    value.version === 1 &&
    Array.isArray(value.savedDecisionIds) &&
    value.savedDecisionIds.every(isPositiveInteger) &&
    Array.isArray(value.collections) &&
    value.collections.every(isWorkspaceCollection) &&
    Array.isArray(value.notes) &&
    value.notes.every(isPersonalDecisionNote) &&
    Array.isArray(value.recentlyViewed) &&
    value.recentlyViewed.every(isRecentlyViewedDecision)
  );
}

export function parseWorkspaceData(value: unknown): WorkspaceData {
  if (!isRecord(value) || value.version !== 1) {
    throw new Error('Workspace storage has an unsupported or invalid format.');
  }

  if (!isWorkspaceData(value)) {
    throw new Error('Workspace storage contains invalid collections, notes, or activity.');
  }

  return value;
}

export function readWorkspaceData(): WorkspaceData {
  if (typeof window === 'undefined') return emptyWorkspaceData();
  const stored = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
  if (!stored) return emptyWorkspaceData();

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    throw new Error('Workspace storage could not be read because its JSON is invalid.');
  }
  return parseWorkspaceData(parsed);
}

export function updateWorkspaceData(
  update: (current: WorkspaceData) => WorkspaceData,
): WorkspaceData {
  if (typeof window === 'undefined') {
    throw new Error('Workspace changes can only be saved in a browser.');
  }
  const next = parseWorkspaceData(update(readWorkspaceData()));
  window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(WORKSPACE_UPDATED_EVENT));
  return next;
}

export function saveDecision(data: WorkspaceData, decisionId: number): WorkspaceData {
  if (!isPositiveInteger(decisionId)) throw new Error('Decision ID must be a positive integer.');
  if (data.savedDecisionIds.includes(decisionId)) return data;
  return { ...data, savedDecisionIds: [...data.savedDecisionIds, decisionId] };
}

export function removeSavedDecision(data: WorkspaceData, decisionId: number): WorkspaceData {
  return {
    ...data,
    savedDecisionIds: data.savedDecisionIds.filter((id) => id !== decisionId),
    collections: data.collections.map((collection) => ({
      ...collection,
      decisionIds: collection.decisionIds.filter((id) => id !== decisionId),
    })),
  };
}

export function createCollection(
  data: WorkspaceData,
  name: string,
  id = crypto.randomUUID(),
  createdAt = new Date().toISOString(),
): WorkspaceData {
  const normalizedName = name.trim();
  if (!normalizedName) throw new Error('Enter a collection name.');
  if (
    data.collections.some(
      (collection) => collection.name.toLowerCase() === normalizedName.toLowerCase(),
    )
  ) {
    throw new Error('A collection with that name already exists.');
  }
  return {
    ...data,
    collections: [...data.collections, { id, name: normalizedName, decisionIds: [], createdAt }],
  };
}

export function setCollectionMembership(
  data: WorkspaceData,
  collectionId: string,
  decisionId: number,
  included: boolean,
): WorkspaceData {
  if (included && !data.savedDecisionIds.includes(decisionId)) {
    throw new Error('Only saved decisions can be added to a collection.');
  }
  return {
    ...data,
    collections: data.collections.map((collection) => {
      if (collection.id !== collectionId) return collection;
      const hasDecision = collection.decisionIds.includes(decisionId);
      if (hasDecision === included) return collection;
      return {
        ...collection,
        decisionIds: included
          ? [...collection.decisionIds, decisionId]
          : collection.decisionIds.filter((id) => id !== decisionId),
      };
    }),
  };
}

export function deleteCollection(data: WorkspaceData, collectionId: string): WorkspaceData {
  return {
    ...data,
    collections: data.collections.filter((collection) => collection.id !== collectionId),
  };
}

export function addPersonalNote(
  data: WorkspaceData,
  decisionId: number,
  body: string,
  id = crypto.randomUUID(),
  now = new Date().toISOString(),
): WorkspaceData {
  const content = body.trim();
  if (!isPositiveInteger(decisionId)) throw new Error('Decision ID must be a positive integer.');
  if (!content) throw new Error('A personal note cannot be empty.');
  return {
    ...data,
    notes: [...data.notes, { id, decisionId, body: content, createdAt: now, updatedAt: now }],
  };
}

export function editPersonalNote(
  data: WorkspaceData,
  noteId: string,
  body: string,
  now = new Date().toISOString(),
): WorkspaceData {
  const content = body.trim();
  if (!content) throw new Error('A personal note cannot be empty.');
  return {
    ...data,
    notes: data.notes.map((note) =>
      note.id === noteId ? { ...note, body: content, updatedAt: now } : note,
    ),
  };
}

export function deletePersonalNote(data: WorkspaceData, noteId: string): WorkspaceData {
  return { ...data, notes: data.notes.filter((note) => note.id !== noteId) };
}

export function recordDecisionView(
  data: WorkspaceData,
  decisionId: number,
  viewedAt = new Date().toISOString(),
): WorkspaceData {
  if (!isPositiveInteger(decisionId)) throw new Error('Decision ID must be a positive integer.');
  return {
    ...data,
    recentlyViewed: [
      { decisionId, viewedAt },
      ...data.recentlyViewed.filter((item) => item.decisionId !== decisionId),
    ].slice(0, 20),
  };
}
