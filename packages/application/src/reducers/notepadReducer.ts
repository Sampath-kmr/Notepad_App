import {
  DEFAULT_FIND_STATE,
  DEFAULT_SETTINGS,
  createDocumentTab,
  createNoteFolder,
  createTodoItem,
  normalizeLineEndings,
  type DocumentTab,
  type EditorSettings,
  type FindReplaceState,
  type FolderColor,
  type FolderFilter,
  type NoteFolder,
  type TodoItem,
} from '@notepad/core';
import {
  MAX_HISTORY_ENTRIES,
  clamp,
  type LineEnding,
  type MobileScreenRoute,
} from '@notepad/shared';

export type ActiveModal =
  | 'none'
  | 'settings'
  | 'goto'
  | 'shortcuts'
  | 'about'
  | 'new-folder'
  | 'folder-picker'
  | 'new-todo';

export type MobilePanel = 'list' | 'editor';

export interface NotepadState {
  tabs: DocumentTab[];
  folders: NoteFolder[];
  todos: TodoItem[];
  selectedFolder: FolderFilter;
  activeTabId: string;
  activeRoute: MobileScreenRoute;
  mobilePanel: MobilePanel;
  isDrawerOpen: boolean;
  settings: EditorSettings;
  findReplace: FindReplaceState;
  activeModal: ActiveModal;
  isZenMode: boolean;
  statusMessage: string | null;
}

export type NotepadAction =
  | {
      type: 'HYDRATE_WORKSPACE';
      tabs: DocumentTab[];
      folders?: NoteFolder[];
      todos?: TodoItem[];
      activeTabId: string;
      settings?: Partial<EditorSettings>;
    }
  | { type: 'NEW_TAB'; title?: string; content?: string; id?: string; folderId?: string | null; cardColor?: FolderColor }
  | { type: 'OPEN_TAB'; tab: DocumentTab }
  | { type: 'CLOSE_TAB'; tabId: string }
  | { type: 'TRASH_TABS'; tabIds: string[]; deletedAt?: number }
  | { type: 'RESTORE_TABS'; tabIds: string[] }
  | { type: 'DELETE_TABS_PERMANENTLY'; tabIds: string[] }
  | { type: 'SWITCH_TAB'; tabId: string }
  | { type: 'RENAME_TAB'; tabId: string; title: string }
  | { type: 'TOGGLE_PIN_TAB'; tabId: string }
  | { type: 'SET_TAB_CARD_COLOR'; tabId: string; color: FolderColor }
  | { type: 'MOVE_TAB_TO_FOLDER'; tabId: string; folderId: string | null }
  | { type: 'CREATE_FOLDER'; name: string; color?: FolderColor; parentId?: string | null; id?: string }
  | { type: 'DELETE_FOLDER'; folderId: string }
  | { type: 'SELECT_FOLDER'; filter: FolderFilter }
  | { type: 'SET_DRAWER_OPEN'; open: boolean }
  | { type: 'SET_MOBILE_PANEL'; panel: MobilePanel }
  | { type: 'ADD_TODO'; text: string; dueLabel?: string; dueAt?: number | null; color?: FolderColor; id?: string }
  | { type: 'TOGGLE_TODO'; id: string }
  | { type: 'DELETE_TODO'; id: string }
  | { type: 'MARK_TODO_REMINDED'; id: string; remindedAt: number }
  | { type: 'RESTORE_BACKUP'; tabs: DocumentTab[]; folders: NoteFolder[]; todos: TodoItem[]; settings?: Partial<EditorSettings> }
  | { type: 'APPLY_SYNC'; tabs: DocumentTab[]; folders: NoteFolder[]; todos: TodoItem[] }
  | { type: 'UPDATE_CONTENT'; tabId: string; content: string; cursorOffset?: number; recordHistory?: boolean }
  | { type: 'UPDATE_CURSOR'; tabId: string; cursorOffset: number }
  | { type: 'UNDO'; tabId: string }
  | { type: 'REDO'; tabId: string }
  | { type: 'MARK_SAVED'; tabId: string; title?: string }
  | { type: 'SET_LINE_ENDING'; tabId: string; lineEnding: LineEnding }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<EditorSettings> }
  | { type: 'RESET_SETTINGS' }
  | { type: 'ZOOM_STEP'; delta: number }
  | { type: 'ZOOM_RESET' }
  | { type: 'OPEN_FIND'; showReplace?: boolean; initialQuery?: string }
  | { type: 'CLOSE_FIND' }
  | { type: 'UPDATE_FIND'; patch: Partial<FindReplaceState> }
  | { type: 'SET_MODAL'; modal: ActiveModal }
  | { type: 'SET_ROUTE'; route: MobileScreenRoute }
  | { type: 'TOGGLE_ZEN_MODE' }
  | { type: 'SET_STATUS_MESSAGE'; message: string | null };

function updateTabById(
  tabs: DocumentTab[],
  tabId: string,
  updater: (tab: DocumentTab) => DocumentTab,
): DocumentTab[] {
  return tabs.map((tab) => (tab.id === tabId ? updater(tab) : tab));
}

export function notepadReducer(state: NotepadState, action: NotepadAction): NotepadState {
  switch (action.type) {
    case 'HYDRATE_WORKSPACE': {
      const tabs = action.tabs.length > 0 ? action.tabs : state.tabs;
      const activePool = tabs.filter((t) => !t.deletedAt);
      const fallbackPool = activePool.length > 0 ? activePool : tabs;
      const activeTabId = fallbackPool.some((t) => t.id === action.activeTabId)
        ? action.activeTabId
        : fallbackPool[0].id;
      return {
        ...state,
        tabs,
        folders: action.folders ?? state.folders,
        todos: action.todos ?? state.todos,
        activeTabId,
        settings: action.settings ? { ...state.settings, ...action.settings } : state.settings,
      };
    }

    case 'NEW_TAB': {
      const untitledCount = state.tabs.filter((t) => t.title.startsWith('Untitled')).length;
      const defaultTitle = untitledCount === 0 ? 'Untitled.txt' : `Untitled-${untitledCount + 1}.txt`;
      const defaultFolder =
        action.folderId !== undefined
          ? action.folderId
          : state.selectedFolder !== 'all' && state.selectedFolder !== 'uncategorized'
            ? state.selectedFolder
            : null;
      const newTab = createDocumentTab({
        id: action.id,
        title: action.title !== undefined ? action.title : defaultTitle,
        content: action.content ?? '',
        savedContent: action.content ?? '',
        folderId: defaultFolder,
        cardColor: action.cardColor,
      });
      return {
        ...state,
        tabs: [...state.tabs, newTab],
        activeTabId: newTab.id,
        activeRoute: 'notes',
        mobilePanel: 'editor',
        isDrawerOpen: false,
      };
    }

    case 'OPEN_TAB': {
      const existing = state.tabs.find((t) => t.id === action.tab.id);
      if (existing) {
        return { ...state, activeTabId: existing.id, activeRoute: 'notes', mobilePanel: 'editor' };
      }
      return {
        ...state,
        tabs: [...state.tabs, action.tab],
        activeTabId: action.tab.id,
        activeRoute: 'notes',
        mobilePanel: 'editor',
      };
    }

    case 'CLOSE_TAB': {
      const idx = state.tabs.findIndex((t) => t.id === action.tabId);
      if (idx === -1) return state;

      const remaining = state.tabs.filter((t) => t.id !== action.tabId);
      if (remaining.length === 0) {
        const fresh = createDocumentTab({ title: 'Untitled.txt', content: '', savedContent: '' });
        return {
          ...state,
          tabs: [fresh],
          activeTabId: fresh.id,
        };
      }

      let nextActiveId = state.activeTabId;
      if (state.activeTabId === action.tabId) {
        const fallbackIdx = Math.min(idx, remaining.length - 1);
        nextActiveId = remaining[fallbackIdx].id;
      }

      return {
        ...state,
        tabs: remaining,
        activeTabId: nextActiveId,
      };
    }

    case 'TRASH_TABS': {
      if (action.tabIds.length === 0) return state;
      const idSet = new Set(action.tabIds);
      const deletedAt = action.deletedAt ?? Date.now();
      let nextTabs = state.tabs.map((t) =>
        idSet.has(t.id) ? { ...t, deletedAt, pinned: false, updatedAt: deletedAt } : t,
      );
      let activePool = nextTabs.filter((t) => !t.deletedAt);
      if (activePool.length === 0) {
        const fresh = createDocumentTab({ title: 'Untitled.txt', content: '', savedContent: '' });
        nextTabs = [...nextTabs, fresh];
        activePool = [fresh];
      }
      const nextActiveId = activePool.some((t) => t.id === state.activeTabId)
        ? state.activeTabId
        : activePool[0].id;
      return {
        ...state,
        tabs: nextTabs,
        activeTabId: nextActiveId,
      };
    }

    case 'RESTORE_TABS': {
      if (action.tabIds.length === 0) return state;
      const idSet = new Set(action.tabIds);
      const folderIds = new Set(state.folders.map((f) => f.id));
      const nextTabs = state.tabs.map((t) =>
        idSet.has(t.id)
          ? {
              ...t,
              deletedAt: null,
              folderId: t.folderId && folderIds.has(t.folderId) ? t.folderId : null,
              updatedAt: Date.now(),
            }
          : t,
      );
      return {
        ...state,
        tabs: nextTabs,
      };
    }

    case 'DELETE_TABS_PERMANENTLY': {
      if (action.tabIds.length === 0) return state;
      const idSet = new Set(action.tabIds);
      let nextTabs = state.tabs.filter((t) => !idSet.has(t.id));
      let activePool = nextTabs.filter((t) => !t.deletedAt);
      if (activePool.length === 0) {
        const fresh = createDocumentTab({ title: 'Untitled.txt', content: '', savedContent: '' });
        nextTabs = [...nextTabs, fresh];
        activePool = [fresh];
      }
      const nextActiveId = activePool.some((t) => t.id === state.activeTabId)
        ? state.activeTabId
        : activePool[0].id;
      return {
        ...state,
        tabs: nextTabs,
        activeTabId: nextActiveId,
      };
    }

    case 'SWITCH_TAB': {
      if (!state.tabs.some((t) => t.id === action.tabId)) return state;
      return {
        ...state,
        activeTabId: action.tabId,
        activeRoute: 'notes',
        mobilePanel: 'editor',
        isDrawerOpen: false,
      };
    }

    case 'RENAME_TAB': {
      const trimmed = action.title.trim();
      if (!trimmed) return state;
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => ({
          ...tab,
          title: trimmed,
          updatedAt: Date.now(),
        })),
      };
    }

    case 'TOGGLE_PIN_TAB': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => ({
          ...tab,
          pinned: !tab.pinned,
          updatedAt: Date.now(),
        })),
      };
    }

    case 'SET_TAB_CARD_COLOR': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => ({
          ...tab,
          cardColor: action.color,
          updatedAt: Date.now(),
        })),
      };
    }

    case 'MOVE_TAB_TO_FOLDER': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => ({
          ...tab,
          folderId: action.folderId,
          updatedAt: Date.now(),
        })),
      };
    }

    case 'CREATE_FOLDER': {
      const folder = createNoteFolder({
        id: action.id,
        name: action.name,
        color: action.color,
        parentId: action.parentId ?? null,
      });
      return {
        ...state,
        folders: [...state.folders, folder],
      };
    }

    case 'DELETE_FOLDER': {
      return {
        ...state,
        folders: state.folders.filter((f) => f.id !== action.folderId && f.parentId !== action.folderId),
        tabs: state.tabs.map((t) => (t.folderId === action.folderId ? { ...t, folderId: null } : t)),
        selectedFolder: state.selectedFolder === action.folderId ? 'all' : state.selectedFolder,
      };
    }

    case 'SELECT_FOLDER': {
      return {
        ...state,
        selectedFolder: action.filter,
        activeRoute: 'notes',
        mobilePanel: 'list',
        isDrawerOpen: false,
      };
    }

    case 'SET_DRAWER_OPEN': {
      return {
        ...state,
        isDrawerOpen: action.open,
      };
    }

    case 'SET_MOBILE_PANEL': {
      return {
        ...state,
        mobilePanel: action.panel,
        isDrawerOpen: false,
      };
    }

    case 'ADD_TODO': {
      const trimmed = action.text.trim();
      if (!trimmed) return state;
      return {
        ...state,
        todos: [
          createTodoItem(trimmed, action.id, {
            dueLabel: action.dueLabel,
            dueAt: action.dueAt ?? null,
            color: action.color,
          }),
          ...state.todos,
        ],
      };
    }

    case 'TOGGLE_TODO': {
      const now = Date.now();
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.id ? { ...t, completed: !t.completed, updatedAt: now } : t,
        ),
      };
    }

    case 'DELETE_TODO': {
      return {
        ...state,
        todos: state.todos.filter((t) => t.id !== action.id),
      };
    }

    case 'MARK_TODO_REMINDED': {
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.id ? { ...t, remindedAt: action.remindedAt } : t,
        ),
      };
    }

    case 'RESTORE_BACKUP': {
      const tabs =
        action.tabs.length > 0
          ? action.tabs
          : [createDocumentTab({ title: 'Untitled.txt', content: '', savedContent: '' })];
      const activePool = tabs.filter((t) => !t.deletedAt);
      const fallbackPool = activePool.length > 0 ? activePool : tabs;
      return {
        ...state,
        tabs,
        folders: action.folders,
        todos: action.todos,
        activeTabId: fallbackPool[0].id,
        selectedFolder: 'all',
        settings: action.settings ? { ...state.settings, ...action.settings } : state.settings,
      };
    }

    case 'APPLY_SYNC': {
      const tabs = action.tabs.length > 0 ? action.tabs : state.tabs;
      const activePool = tabs.filter((t) => !t.deletedAt);
      const fallbackPool = activePool.length > 0 ? activePool : tabs;
      const nextActiveId = fallbackPool.some((t) => t.id === state.activeTabId)
        ? state.activeTabId
        : fallbackPool[0].id;
      return {
        ...state,
        tabs,
        folders: action.folders,
        todos: action.todos,
        activeTabId: nextActiveId,
      };
    }

    case 'UPDATE_CONTENT': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => {
          if (tab.content === action.content) return tab;
          const shouldRecord = action.recordHistory !== false;
          const nextUndo = shouldRecord
            ? [...tab.undoStack, { content: tab.content, cursorOffset: tab.cursorOffset }].slice(
                -MAX_HISTORY_ENTRIES,
              )
            : tab.undoStack;

          return {
            ...tab,
            content: action.content,
            cursorOffset: action.cursorOffset ?? tab.cursorOffset,
            updatedAt: Date.now(),
            undoStack: nextUndo,
            redoStack: [],
          };
        }),
      };
    }

    case 'UPDATE_CURSOR': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) =>
          tab.cursorOffset === action.cursorOffset
            ? tab
            : { ...tab, cursorOffset: action.cursorOffset },
        ),
      };
    }

    case 'UNDO': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => {
          if (tab.undoStack.length === 0) return tab;
          const previous = tab.undoStack[tab.undoStack.length - 1];
          return {
            ...tab,
            content: previous.content,
            cursorOffset: previous.cursorOffset,
            updatedAt: Date.now(),
            undoStack: tab.undoStack.slice(0, -1),
            redoStack: [
              ...tab.redoStack,
              { content: tab.content, cursorOffset: tab.cursorOffset },
            ].slice(-MAX_HISTORY_ENTRIES),
          };
        }),
      };
    }

    case 'REDO': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => {
          if (tab.redoStack.length === 0) return tab;
          const next = tab.redoStack[tab.redoStack.length - 1];
          return {
            ...tab,
            content: next.content,
            cursorOffset: next.cursorOffset,
            updatedAt: Date.now(),
            redoStack: tab.redoStack.slice(0, -1),
            undoStack: [
              ...tab.undoStack,
              { content: tab.content, cursorOffset: tab.cursorOffset },
            ].slice(-MAX_HISTORY_ENTRIES),
          };
        }),
      };
    }

    case 'MARK_SAVED': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => ({
          ...tab,
          title: action.title ?? tab.title,
          savedContent: tab.content,
          updatedAt: Date.now(),
        })),
      };
    }

    case 'SET_LINE_ENDING': {
      return {
        ...state,
        tabs: updateTabById(state.tabs, action.tabId, (tab) => ({
          ...tab,
          lineEnding: action.lineEnding,
          content: normalizeLineEndings(tab.content, action.lineEnding),
        })),
      };
    }

    case 'UPDATE_SETTINGS': {
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.patch,
        },
      };
    }

    case 'RESET_SETTINGS': {
      return {
        ...state,
        settings: { ...DEFAULT_SETTINGS },
      };
    }

    case 'ZOOM_STEP': {
      return {
        ...state,
        settings: {
          ...state.settings,
          zoomPercent: clamp(state.settings.zoomPercent + action.delta, 60, 220),
        },
      };
    }

    case 'ZOOM_RESET': {
      return {
        ...state,
        settings: {
          ...state.settings,
          zoomPercent: 100,
        },
      };
    }

    case 'OPEN_FIND': {
      return {
        ...state,
        activeRoute: 'notes',
        mobilePanel: 'editor',
        findReplace: {
          ...state.findReplace,
          isOpen: true,
          showReplace: action.showReplace ?? state.findReplace.showReplace,
          query: action.initialQuery !== undefined ? action.initialQuery : state.findReplace.query,
          activeMatchIndex: 0,
        },
      };
    }

    case 'CLOSE_FIND': {
      return {
        ...state,
        findReplace: {
          ...DEFAULT_FIND_STATE,
          query: state.findReplace.query,
          replaceWith: state.findReplace.replaceWith,
          matchCase: state.findReplace.matchCase,
          wholeWord: state.findReplace.wholeWord,
        },
      };
    }

    case 'UPDATE_FIND': {
      return {
        ...state,
        findReplace: {
          ...state.findReplace,
          ...action.patch,
        },
      };
    }

    case 'SET_MODAL': {
      return {
        ...state,
        activeModal: action.modal,
      };
    }

    case 'SET_ROUTE': {
      return {
        ...state,
        activeRoute: action.route,
      };
    }

    case 'TOGGLE_ZEN_MODE': {
      return {
        ...state,
        isZenMode: !state.isZenMode,
      };
    }

    case 'SET_STATUS_MESSAGE': {
      return {
        ...state,
        statusMessage: action.message,
      };
    }

    default:
      return state;
  }
}
