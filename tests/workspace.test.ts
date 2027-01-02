import { describe, expect, it, vi } from 'vitest';
import { DecisionDetailSchema } from '../shared/api';
import detailFixture from '../shared/fixtures/api/decision_detail.json';
import {
  addPersonalNote,
  createCollection,
  deleteCollection,
  deletePersonalNote,
  editPersonalNote,
  emptyWorkspaceData,
  parseWorkspaceData,
  readWorkspaceData,
  recordDecisionView,
  removeSavedDecision,
  saveDecision,
  setCollectionMembership,
  updateWorkspaceData,
  WORKSPACE_STORAGE_KEY,
} from '../apps/web/lib/workspace-store';
import { buildWorkspaceJson, buildWorkspaceMarkdown } from '../apps/web/lib/workspace-export';

const detail = DecisionDetailSchema.parse(detailFixture);
const createdAt = '2027-01-02T10:00:00.000Z';

describe('browser-local My Workspace data', () => {
  it('persists only user-selected IDs and personal metadata in browser storage', () => {
    const values = new Map<string, string>();
    const dispatchEvent = vi.fn();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
      dispatchEvent,
    });

    try {
      updateWorkspaceData((current) => saveDecision(current, 12));
      const saved = readWorkspaceData();
      expect(saved.savedDecisionIds).toEqual([12]);
      expect(JSON.parse(values.get(WORKSPACE_STORAGE_KEY) || '{}')).toEqual(saved);
      expect(dispatchEvent).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('creates collections, manages membership, and removes saved items without deleting notes', () => {
    let data = saveDecision(emptyWorkspaceData(), 12);
    data = createCollection(data, 'Storage decisions', 'collection-1', createdAt);
    data = setCollectionMembership(data, 'collection-1', 12, true);
    data = addPersonalNote(data, 12, 'Review migration risk.', 'note-1', createdAt);
    expect(() => createCollection(data, ' STORAGE DECISIONS ', 'collection-2', createdAt)).toThrow(
      'A collection with that name already exists.',
    );
    data = removeSavedDecision(data, 12);

    expect(data.savedDecisionIds).toEqual([]);
    expect(data.collections[0].decisionIds).toEqual([]);
    expect(data.notes[0].body).toBe('Review migration risk.');

    data = deleteCollection(data, 'collection-1');
    expect(data.collections).toEqual([]);
    expect(() => createCollection(data, '   ', 'collection-2', createdAt)).toThrow(
      'Enter a collection name.',
    );
  });

  it('supports editing and deleting notes while keeping their record separate', () => {
    const initial = addPersonalNote(emptyWorkspaceData(), 12, 'First note', 'note-1', createdAt);
    const edited = editPersonalNote(
      initial,
      'note-1',
      'Updated private note.',
      '2027-01-03T10:00:00.000Z',
    );
    expect(edited.notes[0]).toMatchObject({
      decisionId: 12,
      body: 'Updated private note.',
      createdAt,
      updatedAt: '2027-01-03T10:00:00.000Z',
    });

    expect(deletePersonalNote(edited, 'note-1').notes).toEqual([]);
    expect(() => addPersonalNote(initial, 12, '  ', 'note-2', createdAt)).toThrow(
      'A personal note cannot be empty.',
    );
  });

  it('records actual recent visits once per decision, newest first, with a bounded history', () => {
    let data = emptyWorkspaceData();
    data = recordDecisionView(data, 12, '2027-01-02T10:00:00.000Z');
    data = recordDecisionView(data, 13, '2027-01-02T10:01:00.000Z');
    data = recordDecisionView(data, 12, '2027-01-02T10:02:00.000Z');

    expect(data.recentlyViewed).toEqual([
      { decisionId: 12, viewedAt: '2027-01-02T10:02:00.000Z' },
      { decisionId: 13, viewedAt: '2027-01-02T10:01:00.000Z' },
    ]);
    for (let id = 20; id < 45; id += 1) {
      data = recordDecisionView(data, id, new Date(Date.UTC(2027, 0, id)).toISOString());
    }
    expect(data.recentlyViewed).toHaveLength(20);
  });

  it('rejects corrupted workspace records instead of silently replacing user data', () => {
    expect(parseWorkspaceData(emptyWorkspaceData())).toEqual(emptyWorkspaceData());
    expect(() => parseWorkspaceData({ version: 1, savedDecisionIds: ['12'] })).toThrow(
      'Workspace storage contains invalid collections, notes, or activity.',
    );
  });

  it('exports recovered decision data and clearly separate personal notes', () => {
    const note = {
      id: 'note-1',
      decisionId: 12,
      body: 'Check whether the runtime constraint still applies.',
      createdAt,
      updatedAt: createdAt,
    };
    const json = buildWorkspaceJson([detail], [note]);
    const markdown = buildWorkspaceMarkdown([detail], [note]);

    expect(json.decisions).toEqual([detail]);
    expect(json.personalNotes).toEqual([note]);
    expect(markdown).toContain(detail.title);
    expect(markdown).toContain(detail.sourceUrl);
    expect(markdown).toContain('Check whether the runtime constraint still applies.');
    expect(markdown).toContain('not part of the recovered decision');
  });

  it('includes notes retained for decisions removed from saved items in Markdown export', () => {
    const note = {
      id: 'note-2',
      decisionId: 99,
      body: 'Keep this note after unsaving.',
      createdAt,
      updatedAt: createdAt,
    };

    expect(buildWorkspaceMarkdown([detail], [note])).toContain(
      'Decision #99: Keep this note after unsaving.',
    );
  });
});
