import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  DocumentUseCases,
  notepadReducer,
  type ActiveModal,
  type ApkUpdateInfo,
  type MobilePanel,
  type NativePlatformPort,
  type NotepadState,
} from '@notepad/application';

export type ApkDownloadState =
  | { status: 'idle' }
  | { status: 'downloading'; progress: number | null }
  | { status: 'installing' };
import {
  DEFAULT_FIND_STATE,
  DEFAULT_SETTINGS,
  createDocumentTab,
  createNoteFolder,
  createTodoItem,
  formatTimestampForNotepad,
  getOffsetForLine,
  isTabDirty,
  type DocumentTab,
  type EditorSettings,
  type FindReplaceState,
  type FolderColor,
  type FolderFilter,
  type TodoItem,
} from '@notepad/core';
import {
  CapacitorFileSystemService,
  CapacitorNativePlatformAdapter,
  CapacitorPreferencesAdapter,
  SessionStorageAdapter,
  SqliteDocumentRepository,
} from '@notepad/infrastructure';
import {
  CURRENT_APP_VERSION,
  getThemeMeta,
  type LineEnding,
  type MobileScreenRoute,
} from '@notepad/shared';

interface NotepadContextValue {
  state: NotepadState;
  activeTab: DocumentTab;
  editorRef: React.RefObject<HTMLTextAreaElement | null>;
  newTab: (folderId?: string | null, title?: string) => void;
  openFile: () => Promise<void>;
  saveFile: (exportToDevice?: boolean, forceSaveAs?: boolean) => Promise<void>;
  shareActiveDocument: () => Promise<void>;
  closeTab: (tabId: string) => void;
  deleteTabs: (tabIds: string[]) => void;
  switchTab: (tabId: string) => void;
  renameTab: (tabId: string, title: string) => void;
  togglePinTab: (tabId: string) => void;
  setTabCardColor: (tabId: string, color: FolderColor) => void;
  moveTabToFolder: (tabId: string, folderId: string | null) => void;
  createFolder: (name: string, color?: FolderColor, parentId?: string | null) => void;
  deleteFolder: (folderId: string) => void;
  selectFolder: (filter: FolderFilter) => void;
  setDrawerOpen: (open: boolean) => void;
  setMobilePanel: (panel: MobilePanel) => void;
  addTodo: (text: string, dueLabel?: string, color?: FolderColor) => void;
  toggleTodo: (id: string) => void;
  deleteTodo: (id: string) => void;
  updateContent: (content: string, cursorOffset?: number) => void;
  updateCursor: (cursorOffset: number) => void;
  undo: () => void;
  redo: () => void;
  insertTimestamp: () => void;
  goToLine: (lineNumber: number) => void;
  setLineEnding: (lineEnding: LineEnding) => void;
  updateSettings: (patch: Partial<EditorSettings>) => void;
  resetSettings: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomReset: () => void;
  openFind: (showReplace?: boolean) => void;
  closeFind: () => void;
  updateFind: (patch: Partial<FindReplaceState>) => void;
  setModal: (modal: ActiveModal) => void;
  setRoute: (route: MobileScreenRoute) => void;
  toggleZenMode: () => void;
  showToast: (msg: string) => void;
  focusEditor: (selectionStart?: number, selectionEnd?: number) => void;
  registerOverlayBackHandler: (handler: () => boolean) => () => void;
  refreshWorkspace: () => Promise<void>;
  apkUpdate: ApkUpdateInfo | null;
  availableApkUpdate: ApkUpdateInfo | null;
  apkUpdateManual: boolean;
  apkDownloadState: ApkDownloadState;
  openApkUpdatePopup: () => void;
  dismissApkUpdate: () => void;
  downloadApkUpdate: () => void;
}

const NotepadContext = createContext<NotepadContextValue | null>(null);

const TODOS_KEY = 'todos_v1';
const DISMISSED_APK_UPDATE_KEY = 'notepad_dismissed_apk_version';

function readDismissedApkVersion(): string | null {
  try {
    return window.localStorage.getItem(DISMISSED_APK_UPDATE_KEY);
  } catch {
    return null;
  }
}

function writeDismissedApkVersion(version: string): void {
  try {
    window.localStorage.setItem(DISMISSED_APK_UPDATE_KEY, version);
  } catch {
    // Ignore storage restriction errors
  }
}

function loadInitialTodos(session: SessionStorageAdapter): TodoItem[] {
  const saved = session.getJSON<TodoItem[]>(TODOS_KEY);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  return [
    createTodoItem('Review mobile Notes UI layout', 'todo-1', {
      dueLabel: 'Today, 5:30 PM | Every day',
      color: 'blue',
    }),
    createTodoItem('Organize folders & pinned notes', 'todo-2', {
      dueLabel: 'Tomorrow, 9:30 AM',
      color: 'green',
    }),
    createTodoItem('Setup SQLite offline database', 'todo-3', {
      dueLabel: 'Completed',
      color: 'yellow',
      completed: true,
    }),
    createTodoItem('Prepare Android Capacitor sync', 'todo-4', {
      color: 'pink',
      completed: true,
    }),
  ];
}

function makeInitialState(): NotepadState {
  const session = new SessionStorageAdapter();
  const initialTab = createDocumentTab({
    id: 'welcome-doc',
    title: 'Welcome.txt',
    content: 'Loading workspace...',
    savedContent: 'Loading workspace...',
  });
  return {
    tabs: [initialTab],
    folders: [],
    todos: loadInitialTodos(session),
    selectedFolder: 'all',
    activeTabId: initialTab.id,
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

export interface NotepadProviderProps {
  children: React.ReactNode;
  nativePlatformOverride?: NativePlatformPort;
}

export function NotepadProvider({ children, nativePlatformOverride }: NotepadProviderProps) {
  const [state, dispatch] = useReducer(notepadReducer, undefined, makeInitialState);
  const [apkUpdate, setApkUpdate] = useState<ApkUpdateInfo | null>(null);
  const [availableApkUpdate, setAvailableApkUpdate] = useState<ApkUpdateInfo | null>(null);
  const [apkUpdateManual, setApkUpdateManual] = useState(false);
  const [apkDownloadState, setApkDownloadState] = useState<ApkDownloadState>({ status: 'idle' });
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const overlayBackHandlersRef = useRef<Set<() => boolean>>(new Set());

  const registerOverlayBackHandler = useCallback((handler: () => boolean) => {
    overlayBackHandlersRef.current.add(handler);
    return () => {
      overlayBackHandlersRef.current.delete(handler);
    };
  }, []);
  const hydratedRef = useRef(false);

  const docsRepo = useMemo(() => new SqliteDocumentRepository(), []);
  const sessionAdapter = useMemo(() => new SessionStorageAdapter(), []);
  const prefsRepo = useMemo(() => new CapacitorPreferencesAdapter(), []);
  const fileService = useMemo(() => new CapacitorFileSystemService(), []);
  const nativePlatform = useMemo(
    () => nativePlatformOverride ?? new CapacitorNativePlatformAdapter(),
    [nativePlatformOverride],
  );
  const useCases = useMemo(
    () => new DocumentUseCases(docsRepo, prefsRepo, fileService),
    [docsRepo, fileService, prefsRepo],
  );

  const activeTab = useMemo(
    () => state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0],
    [state.tabs, state.activeTabId],
  );

  // Hydrate offline-first SQLite workspace + Capacitor Preferences on mount
  useEffect(() => {
    let active = true;
    void useCases.loadWorkspace().then((ws) => {
      if (!active) return;
      hydratedRef.current = true;
      dispatch({
        type: 'HYDRATE_WORKSPACE',
        tabs: ws.tabs,
        folders: ws.folders,
        activeTabId: ws.activeTabId,
        settings: ws.settings ?? undefined,
      });
    });
    return () => {
      active = false;
    };
  }, [useCases]);

  // Background check for newer Android APK releases (never blocks offline launch or web)
  useEffect(() => {
    let active = true;
    void nativePlatform.checkForApkUpdate(CURRENT_APP_VERSION).then((update) => {
      if (!active) return;
      setAvailableApkUpdate(update);
      if (!update || readDismissedApkVersion() === update.version) return;
      setApkUpdate(update);
    });
    return () => {
      active = false;
    };
  }, [nativePlatform]);

  // Sync theme attribute & mobile theme-color meta
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    const meta = getThemeMeta(state.settings.theme);
    const el = document.querySelector('meta[name="theme-color"]');
    if (el) el.setAttribute('content', meta.statusBarColor);
  }, [state.settings.theme]);

  // Tag root element with platform so Android status-bar safe padding applies cleanly
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-platform',
      nativePlatform.isNativeAndroid() ? 'android' : 'web',
    );
  }, [nativePlatform]);

  // Persist active document to SQLite + preferences (debounced)
  useEffect(() => {
    if (!hydratedRef.current) return;
    const timer = window.setTimeout(() => {
      void docsRepo.saveDocument(activeTab);
      void prefsRepo.saveActiveTabId(state.activeTabId);
      void prefsRepo.saveSettings(state.settings);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [activeTab, docsRepo, prefsRepo, state.activeTabId, state.settings]);

  // Persist todos to local session storage
  useEffect(() => {
    sessionAdapter.setJSON(TODOS_KEY, state.todos);
  }, [sessionAdapter, state.todos]);

  // Update browser/WebView title
  useEffect(() => {
    const dirty = isTabDirty(activeTab) ? '● ' : '';
    document.title = `${dirty}${activeTab.title} — NotePad Studio`;
  }, [activeTab]);

  // Android Hardware Back Button handling
  useEffect(() => {
    return nativePlatform.registerBackButton(() => {
      const overlayHandlers = Array.from(overlayBackHandlersRef.current);
      for (let i = overlayHandlers.length - 1; i >= 0; i--) {
        if (overlayHandlers[i]()) return true;
      }
      if (state.activeModal !== 'none') {
        dispatch({ type: 'SET_MODAL', modal: 'none' });
        return true;
      }
      if (state.findReplace.isOpen) {
        dispatch({ type: 'CLOSE_FIND' });
        return true;
      }
      if (state.isZenMode) {
        dispatch({ type: 'TOGGLE_ZEN_MODE' });
        return true;
      }
      if (state.isDrawerOpen) {
        dispatch({ type: 'SET_DRAWER_OPEN', open: false });
        return true;
      }
      if (state.mobilePanel === 'editor') {
        dispatch({ type: 'SET_MOBILE_PANEL', panel: 'list' });
        return true;
      }
      if (state.settings.showSidebar) {
        dispatch({ type: 'UPDATE_SETTINGS', patch: { showSidebar: false } });
        return true;
      }
      return false;
    });
  }, [nativePlatform, state.activeModal, state.findReplace.isOpen, state.isDrawerOpen, state.isZenMode, state.mobilePanel, state.settings.showSidebar]);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    dispatch({ type: 'SET_STATUS_MESSAGE', message: msg });
    toastTimerRef.current = window.setTimeout(() => {
      dispatch({ type: 'SET_STATUS_MESSAGE', message: null });
    }, 2400);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const ws = await useCases.loadWorkspace();
    const hasUnsavedTabs = state.tabs.some((tab) => isTabDirty(tab));
    if (!hasUnsavedTabs) {
      dispatch({
        type: 'HYDRATE_WORKSPACE',
        tabs: ws.tabs,
        folders: ws.folders,
        activeTabId: ws.tabs.some((t) => t.id === state.activeTabId)
          ? state.activeTabId
          : ws.activeTabId,
        settings: ws.settings ?? undefined,
      });
    }
    void nativePlatform.checkForApkUpdate(CURRENT_APP_VERSION).then((update) => {
      setAvailableApkUpdate(update);
    });
  }, [nativePlatform, state.activeTabId, state.tabs, useCases]);

  const openApkUpdatePopup = useCallback(() => {
    if (!availableApkUpdate) return;
    setApkUpdateManual(true);
    setApkUpdate(availableApkUpdate);
  }, [availableApkUpdate]);

  const dismissApkUpdate = useCallback(() => {
    if (apkDownloadState.status !== 'idle') return;
    setApkUpdateManual(false);
    setApkUpdate((prev) => {
      if (prev) writeDismissedApkVersion(prev.version);
      return null;
    });
  }, [apkDownloadState.status]);

  const downloadApkUpdate = useCallback(() => {
    if (apkDownloadState.status !== 'idle') return;
    const target = apkUpdate ?? availableApkUpdate;
    if (!target) return;

    if (!nativePlatform.downloadAndInstallApk) {
      nativePlatform.openExternalUrl(target.downloadUrl);
      showToast(`Downloading NotePad Studio v${target.version}...`);
      setApkUpdateManual(false);
      setApkUpdate(null);
      return;
    }

    setApkDownloadState({ status: 'downloading', progress: null });
    void nativePlatform
      .downloadAndInstallApk(target.downloadUrl, (event) => {
        setApkDownloadState(
          event.status === 'installing'
            ? { status: 'installing' }
            : { status: 'downloading', progress: event.progress },
        );
      })
      .then((started) => {
        setApkDownloadState({ status: 'idle' });
        if (started) {
          showToast(`Opening NotePad Studio v${target.version} installer...`);
          setApkUpdateManual(false);
          setApkUpdate(null);
          return;
        }
        nativePlatform.openExternalUrl(target.downloadUrl);
        showToast(`Downloading NotePad Studio v${target.version}...`);
        setApkUpdateManual(false);
        setApkUpdate(null);
      })
      .catch(() => {
        setApkDownloadState({ status: 'idle' });
        nativePlatform.openExternalUrl(target.downloadUrl);
        showToast(`Downloading NotePad Studio v${target.version}...`);
        setApkUpdateManual(false);
        setApkUpdate(null);
      });
  }, [apkDownloadState.status, apkUpdate, availableApkUpdate, nativePlatform, showToast]);

  const focusEditor = useCallback((selectionStart?: number, selectionEnd?: number) => {
    window.requestAnimationFrame(() => {
      const el = editorRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      if (selectionStart !== undefined) {
        el.setSelectionRange(selectionStart, selectionEnd ?? selectionStart);
      }
    });
  }, []);

  const newTab = useCallback(
    (folderId?: string | null, title?: string) => {
      dispatch({ type: 'NEW_TAB', folderId, title });
      focusEditor(0);
    },
    [focusEditor],
  );

  const openFile = useCallback(async () => {
    const doc = await useCases.openFromFilePicker();
    if (!doc) return;
    dispatch({ type: 'OPEN_TAB', tab: doc });
    showToast(`Opened ${doc.title}`);
    focusEditor(0);
  }, [focusEditor, showToast, useCases]);

  const saveFile = useCallback(
    async (exportToDevice = false, forceSaveAs = false) => {
      const saved = await useCases.saveDocument(activeTab, exportToDevice, forceSaveAs);
      dispatch({ type: 'MARK_SAVED', tabId: saved.id, title: saved.title });
      showToast(`Saved ${saved.title}`);
    },
    [activeTab, showToast, useCases],
  );

  const shareActiveDocument = useCallback(async () => {
    const ok = await nativePlatform.shareDocument(activeTab.title, activeTab.content);
    showToast(ok ? `Shared ${activeTab.title}` : 'Share unavailable');
  }, [activeTab.content, activeTab.title, nativePlatform, showToast]);

  const closeTab = useCallback(
    (tabId: string) => {
      const target = state.tabs.find((t) => t.id === tabId);
      if (target && isTabDirty(target)) {
        const ok = window.confirm(`"${target.title}" has unsaved changes. Close anyway?`);
        if (!ok) return;
      }
      void useCases.deleteDocument(tabId);
      dispatch({ type: 'CLOSE_TAB', tabId });
    },
    [state.tabs, useCases],
  );

  const deleteTabs = useCallback(
    (tabIds: string[]) => {
      if (tabIds.length === 0) return;
      for (const id of tabIds) {
        void useCases.deleteDocument(id);
        dispatch({ type: 'CLOSE_TAB', tabId: id });
      }
      showToast(`Deleted ${tabIds.length} ${tabIds.length === 1 ? 'note' : 'notes'}`);
    },
    [showToast, useCases],
  );

  const switchTab = useCallback(
    (tabId: string) => {
      dispatch({ type: 'SWITCH_TAB', tabId });
      focusEditor();
    },
    [focusEditor],
  );

  const renameTab = useCallback(
    (tabId: string, title: string) => {
      const target = state.tabs.find((t) => t.id === tabId);
      if (target) {
        void useCases.renameDocument(target, title);
      }
      dispatch({ type: 'RENAME_TAB', tabId, title });
    },
    [state.tabs, useCases],
  );

  const togglePinTab = useCallback(
    (tabId: string) => {
      const target = state.tabs.find((t) => t.id === tabId);
      if (target) {
        void docsRepo.saveDocument({ ...target, pinned: !target.pinned, updatedAt: Date.now() });
      }
      dispatch({ type: 'TOGGLE_PIN_TAB', tabId });
    },
    [docsRepo, state.tabs],
  );

  const setTabCardColor = useCallback(
    (tabId: string, color: FolderColor) => {
      const target = state.tabs.find((t) => t.id === tabId);
      if (target) {
        void docsRepo.saveDocument({ ...target, cardColor: color, updatedAt: Date.now() });
      }
      dispatch({ type: 'SET_TAB_CARD_COLOR', tabId, color });
    },
    [docsRepo, state.tabs],
  );

  const addTodo = useCallback((text: string, dueLabel?: string, color?: FolderColor) => {
    dispatch({ type: 'ADD_TODO', text, dueLabel, color });
  }, []);

  const toggleTodo = useCallback((id: string) => {
    dispatch({ type: 'TOGGLE_TODO', id });
  }, []);

  const deleteTodo = useCallback((id: string) => {
    dispatch({ type: 'DELETE_TODO', id });
  }, []);

  const moveTabToFolder = useCallback(
    (tabId: string, folderId: string | null) => {
      const target = state.tabs.find((t) => t.id === tabId);
      if (target) {
        void docsRepo.saveDocument({ ...target, folderId, updatedAt: Date.now() });
      }
      dispatch({ type: 'MOVE_TAB_TO_FOLDER', tabId, folderId });
    },
    [docsRepo, state.tabs],
  );

  const createFolder = useCallback(
    (name: string, color: FolderColor = 'yellow', parentId: string | null = null) => {
      const folder = createNoteFolder({ name, color, parentId });
      void useCases.saveFolder(folder);
      dispatch({ type: 'CREATE_FOLDER', id: folder.id, name: folder.name, color: folder.color, parentId: folder.parentId });
      showToast(`Folder "${folder.name}" created`);
    },
    [showToast, useCases],
  );

  const deleteFolder = useCallback(
    (folderId: string) => {
      void useCases.deleteFolder(folderId);
      dispatch({ type: 'DELETE_FOLDER', folderId });
    },
    [useCases],
  );

  const selectFolder = useCallback((filter: FolderFilter) => {
    dispatch({ type: 'SELECT_FOLDER', filter });
  }, []);

  const setDrawerOpen = useCallback((open: boolean) => {
    dispatch({ type: 'SET_DRAWER_OPEN', open });
  }, []);

  const setMobilePanel = useCallback((panel: MobilePanel) => {
    dispatch({ type: 'SET_MOBILE_PANEL', panel });
  }, []);

  const updateContent = useCallback(
    (content: string, cursorOffset?: number) => {
      dispatch({ type: 'UPDATE_CONTENT', tabId: activeTab.id, content, cursorOffset });
    },
    [activeTab.id],
  );

  const updateCursor = useCallback(
    (cursorOffset: number) => {
      dispatch({ type: 'UPDATE_CURSOR', tabId: activeTab.id, cursorOffset });
    },
    [activeTab.id],
  );

  const undo = useCallback(() => dispatch({ type: 'UNDO', tabId: activeTab.id }), [activeTab.id]);
  const redo = useCallback(() => dispatch({ type: 'REDO', tabId: activeTab.id }), [activeTab.id]);

  const insertTimestamp = useCallback(() => {
    const el = editorRef.current;
    const stamp = formatTimestampForNotepad();
    const start = el ? el.selectionStart : activeTab.cursorOffset;
    const end = el ? el.selectionEnd : activeTab.cursorOffset;
    const next = activeTab.content.slice(0, start) + stamp + activeTab.content.slice(end);
    const nextCursor = start + stamp.length;
    dispatch({ type: 'UPDATE_CONTENT', tabId: activeTab.id, content: next, cursorOffset: nextCursor });
    focusEditor(nextCursor);
  }, [activeTab, focusEditor]);

  const goToLine = useCallback(
    (lineNumber: number) => {
      const offset = getOffsetForLine(activeTab.content, lineNumber);
      dispatch({ type: 'UPDATE_CURSOR', tabId: activeTab.id, cursorOffset: offset });
      dispatch({ type: 'SET_MODAL', modal: 'none' });
      focusEditor(offset);
    },
    [activeTab.content, activeTab.id, focusEditor],
  );

  const setLineEnding = useCallback(
    (lineEnding: LineEnding) => {
      dispatch({ type: 'SET_LINE_ENDING', tabId: activeTab.id, lineEnding });
      showToast(`Line endings: ${lineEnding}`);
    },
    [activeTab.id, showToast],
  );

  const updateSettings = useCallback((patch: Partial<EditorSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch });
  }, []);

  const resetSettings = useCallback(() => {
    dispatch({ type: 'RESET_SETTINGS' });
    showToast('Preferences reset');
  }, [showToast]);

  const zoomIn = useCallback(() => dispatch({ type: 'ZOOM_STEP', delta: 10 }), []);
  const zoomOut = useCallback(() => dispatch({ type: 'ZOOM_STEP', delta: -10 }), []);
  const zoomReset = useCallback(() => dispatch({ type: 'ZOOM_RESET' }), []);

  const openFind = useCallback(
    (showReplace = false) => {
      const el = editorRef.current;
      let selectedText = '';
      if (el && el.selectionStart !== el.selectionEnd) {
        const raw = activeTab.content.slice(el.selectionStart, el.selectionEnd);
        if (!raw.includes('\n')) selectedText = raw;
      }
      dispatch({
        type: 'OPEN_FIND',
        showReplace,
        initialQuery: selectedText || undefined,
      });
    },
    [activeTab.content],
  );

  const closeFind = useCallback(() => {
    dispatch({ type: 'CLOSE_FIND' });
    focusEditor();
  }, [focusEditor]);

  const updateFind = useCallback((patch: Partial<FindReplaceState>) => {
    dispatch({ type: 'UPDATE_FIND', patch });
  }, []);

  const setModal = useCallback((modal: ActiveModal) => {
    dispatch({ type: 'SET_MODAL', modal });
  }, []);

  const setRoute = useCallback((route: MobileScreenRoute) => {
    dispatch({ type: 'SET_ROUTE', route });
  }, []);

  const toggleZenMode = useCallback(() => {
    dispatch({ type: 'TOGGLE_ZEN_MODE' });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();

      if (mod && key === 's') {
        e.preventDefault();
        void saveFile(true, e.shiftKey);
      } else if (mod && key === 'o') {
        e.preventDefault();
        void openFile();
      } else if (mod && key === 'n') {
        e.preventDefault();
        newTab();
      } else if (mod && key === 'w') {
        e.preventDefault();
        closeTab(activeTab.id);
      } else if (mod && key === 'f') {
        e.preventDefault();
        openFind(false);
      } else if (mod && key === 'h') {
        e.preventDefault();
        openFind(true);
      } else if (mod && key === 'g') {
        e.preventDefault();
        setModal('goto');
      } else if (mod && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        zoomIn();
      } else if (mod && e.key === '-') {
        e.preventDefault();
        zoomOut();
      } else if (mod && key === '0') {
        e.preventDefault();
        zoomReset();
      } else if (e.altKey && key === 'z') {
        e.preventDefault();
        updateSettings({ wordWrap: !state.settings.wordWrap });
      } else if (e.key === 'F5') {
        e.preventDefault();
        insertTimestamp();
      } else if (e.key === 'F11') {
        e.preventDefault();
        toggleZenMode();
      } else if (e.key === 'Escape') {
        if (state.activeModal !== 'none') setModal('none');
        else if (state.findReplace.isOpen) closeFind();
        else if (state.isZenMode) toggleZenMode();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTab.id,
    closeFind,
    closeTab,
    insertTimestamp,
    newTab,
    openFile,
    openFind,
    saveFile,
    setModal,
    state.activeModal,
    state.findReplace.isOpen,
    state.isZenMode,
    state.settings.wordWrap,
    toggleZenMode,
    updateSettings,
    zoomIn,
    zoomOut,
    zoomReset,
  ]);

  const value = useMemo<NotepadContextValue>(
    () => ({
      state,
      activeTab,
      editorRef,
      newTab,
      openFile,
      saveFile,
      shareActiveDocument,
      closeTab,
      deleteTabs,
      switchTab,
      renameTab,
      togglePinTab,
      setTabCardColor,
      moveTabToFolder,
      createFolder,
      deleteFolder,
      selectFolder,
      setDrawerOpen,
      setMobilePanel,
      addTodo,
      toggleTodo,
      deleteTodo,
      updateContent,
      updateCursor,
      undo,
      redo,
      insertTimestamp,
      goToLine,
      setLineEnding,
      updateSettings,
      resetSettings,
      zoomIn,
      zoomOut,
      zoomReset,
      openFind,
      closeFind,
      updateFind,
      setModal,
      setRoute,
      toggleZenMode,
      showToast,
      focusEditor,
      registerOverlayBackHandler,
      refreshWorkspace,
      apkUpdate,
      availableApkUpdate,
      apkUpdateManual,
      apkDownloadState,
      openApkUpdatePopup,
      dismissApkUpdate,
      downloadApkUpdate,
    }),
    [
      state,
      activeTab,
      newTab,
      openFile,
      saveFile,
      shareActiveDocument,
      closeTab,
      deleteTabs,
      switchTab,
      renameTab,
      togglePinTab,
      setTabCardColor,
      moveTabToFolder,
      createFolder,
      deleteFolder,
      selectFolder,
      setDrawerOpen,
      setMobilePanel,
      addTodo,
      toggleTodo,
      deleteTodo,
      updateContent,
      updateCursor,
      undo,
      redo,
      insertTimestamp,
      goToLine,
      setLineEnding,
      updateSettings,
      resetSettings,
      zoomIn,
      zoomOut,
      zoomReset,
      openFind,
      closeFind,
      updateFind,
      setModal,
      setRoute,
      toggleZenMode,
      showToast,
      focusEditor,
      registerOverlayBackHandler,
      refreshWorkspace,
      apkUpdate,
      availableApkUpdate,
      apkUpdateManual,
      apkDownloadState,
      openApkUpdatePopup,
      dismissApkUpdate,
      downloadApkUpdate,
    ],
  );

  return <NotepadContext.Provider value={value}>{children}</NotepadContext.Provider>;
}

export function useNotepad(): NotepadContextValue {
  const ctx = useContext(NotepadContext);
  if (!ctx) throw new Error('useNotepad must be used inside NotepadProvider');
  return ctx;
}
