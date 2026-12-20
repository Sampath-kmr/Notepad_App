import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_FIND_STATE,
  DEFAULT_SETTINGS,
  createDocumentTab,
  isTabDirty,
  type DocumentTab,
  type NoteFolder,
} from '@notepad/core';
import {
  DocumentUseCases,
  notepadReducer,
  type DocumentRepository,
  type FileSystemPort,
  type NotepadState,
  type PreferencesRepository,
} from '../src/index';

function makeState(): NotepadState {
  const tab = createDocumentTab({ id: 't1', title: 'Notes.txt', content: 'Hello' });
  return {
    tabs: [tab],
    folders: [],
    todos: [],
    selectedFolder: 'all',
    activeTabId: tab.id,
    activeRoute: 'notes',
    mobilePanel: 'list',
    isDrawerOpen: false,
    settings: { ...DEFAULT_SETTINGS },
    findReplace: { ...DEFAULT_FIND_STATE },
    activeModal: 'none',
    isZenMode: false,
    statusMessage: null,
  };
}

describe('@notepad/application', () => {
  it('handles tab lifecycle, undo/redo, and zoom bounds in notepadReducer', () => {
    let state = makeState();
    state = notepadReducer(state, { type: 'UPDATE_CONTENT', tabId: 't1', content: 'Updated', cursorOffset: 7 });
    expect(isTabDirty(state.tabs[0])).toBe(true);

    state = notepadReducer(state, { type: 'UNDO', tabId: 't1' });
    expect(state.tabs[0].content).toBe('Hello');

    state = notepadReducer(state, { type: 'REDO', tabId: 't1' });
    expect(state.tabs[0].content).toBe('Updated');

    state = notepadReducer(state, { type: 'ZOOM_STEP', delta: 500 });
    expect(state.settings.zoomPercent).toBe(220);
  });

  it('validates and persists documents via DocumentUseCases', async () => {
    const store = new Map<string, DocumentTab>();
    const folderStore = new Map<string, NoteFolder>();
    const docsRepo: DocumentRepository = {
      initialize: vi.fn(async () => {}),
      listDocuments: vi.fn(async () => Array.from(store.values())),
      saveDocument: vi.fn(async (doc) => { store.set(doc.id, doc); }),
      deleteDocument: vi.fn(async (id) => { store.delete(id); }),
      listFolders: vi.fn(async () => Array.from(folderStore.values())),
      saveFolder: vi.fn(async (f) => { folderStore.set(f.id, f); }),
      deleteFolder: vi.fn(async (id) => { folderStore.delete(id); }),
    };
    const prefsRepo: PreferencesRepository = {
      loadSettings: vi.fn(async () => null),
      saveSettings: vi.fn(async () => {}),
      loadActiveTabId: vi.fn(async () => null),
      saveActiveTabId: vi.fn(async () => {}),
    };
    const fsPort: FileSystemPort = {
      pickAndReadFile: vi.fn(async () => ({ title: 'Android.txt', content: 'From Android' })),
      exportFile: vi.fn(async (_id, title) => ({ title, cancelled: false })),
      clearHandle: vi.fn(),
    };

    const useCases = new DocumentUseCases(docsRepo, prefsRepo, fsPort);
    const ws = await useCases.loadWorkspace();
    expect(ws.tabs.length).toBeGreaterThanOrEqual(1);
    expect(ws.tabs[0].title).toBe('Welcome.txt');
    expect(ws.folders.length).toBeGreaterThanOrEqual(1);

    const opened = await useCases.openFromFilePicker();
    expect(opened?.title).toBe('Android.txt');
    expect(store.size).toBe(ws.tabs.length + 1);

    const saved = await useCases.saveDocument({ ...opened!, content: 'Edited' });
    expect(saved.savedContent).toBe('Edited');

    // Trash & restore reducer transitions
    let state = makeState();
    state = notepadReducer(state, { type: 'TRASH_TABS', tabIds: ['t1'], deletedAt: 5000 });
    expect(state.tabs.find((t) => t.id === 't1')?.deletedAt).toBe(5000);
    expect(state.tabs.some((t) => !t.deletedAt)).toBe(true);
    state = notepadReducer(state, { type: 'RESTORE_TABS', tabIds: ['t1'] });
    expect(state.tabs.find((t) => t.id === 't1')?.deletedAt).toBeNull();
    state = notepadReducer(state, { type: 'DELETE_TABS_PERMANENTLY', tabIds: ['t1'] });
    expect(state.tabs.some((t) => t.id === 't1')).toBe(false);
  });
});
