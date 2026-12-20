import {
  createDocumentTab,
  createNoteFolder,
  parseWorkspaceBackup,
  validateDocument,
  type DocumentTab,
  type EditorSettings,
  type NoteFolder,
  type TodoItem,
  type WorkspaceBackupData,
} from '@notepad/core';
import type {
  DocumentRepository,
  FileSystemPort,
  PreferencesRepository,
} from '../services/ports';

export const WELCOME_NOTE_CONTENT = `Welcome to NotePad Studio
=========================

An offline-first Notepad built with React 19, TypeScript, Capacitor, and SQLite.

Features
--------
  - Multi-tab document editing with SQLite offline persistence
  - Mobile Notes Folder Drawer with smooth slide transitions
  - Find & Replace (Ctrl+F / Ctrl+H), Go To Line (Ctrl+G), Zoom
  - Markdown Live Preview & Native Android Share / File Picker
  - 4 Themes: Mica Light, Obsidian Dark, Sepia Paper, Midnight Nord
`;

export class DocumentUseCases {
  constructor(
    private readonly docsRepo: DocumentRepository,
    private readonly prefsRepo: PreferencesRepository,
    private readonly fileSystem: FileSystemPort,
  ) {}

  async loadWorkspace(): Promise<{
    tabs: DocumentTab[];
    folders: NoteFolder[];
    todos: TodoItem[];
    activeTabId: string;
    settings: EditorSettings | null;
  }> {
    await this.docsRepo.initialize();
    let folders = await this.docsRepo.listFolders();
    let tabs = await this.docsRepo.listDocuments();
    const todos = this.docsRepo.listTodos ? await this.docsRepo.listTodos() : [];

    if (folders.length === 0 && tabs.length === 0) {
      const starterFolders: NoteFolder[] = [
        createNoteFolder({ id: 'fld-personal', name: 'Personal', color: 'yellow' }),
        createNoteFolder({ id: 'fld-projects', name: 'Projects', color: 'yellow' }),
        createNoteFolder({ id: 'fld-ideas', name: 'Ideas', color: 'yellow' }),
        createNoteFolder({ id: 'fld-study', name: 'Study', color: 'blue' }),
        createNoteFolder({ id: 'fld-schedule', name: 'Time Table', color: 'pink' }),
        createNoteFolder({ id: 'fld-travel', name: 'Travel', color: 'blue' }),
        createNoteFolder({ id: 'fld-countries', name: 'Countries', color: 'blue', parentId: 'fld-travel' }),
      ];

      for (const f of starterFolders) {
        await this.docsRepo.saveFolder(f);
      }
      folders = starterFolders;

      const starterDocs: DocumentTab[] = [
        createDocumentTab({
          id: 'welcome-doc',
          title: 'Welcome.txt',
          content: WELCOME_NOTE_CONTENT,
          savedContent: WELCOME_NOTE_CONTENT,
          pinned: true,
          folderId: null,
          cardColor: 'yellow',
        }),
        createDocumentTab({
          id: 'doc-project',
          title: 'NotePad Mobile Plan',
          content: 'Offline-first SQLite storage, pastel note cards, smooth drawer transitions',
          savedContent: 'Offline-first SQLite storage, pastel note cards, smooth drawer transitions',
          pinned: true,
          folderId: 'fld-projects',
          cardColor: 'pink',
        }),
        createDocumentTab({
          id: 'doc-idea',
          title: 'PASSPORT',
          content: 'Documents: Aadhaar card (Original, Xerox), Passport copy',
          savedContent: 'Documents: Aadhaar card (Original, Xerox), Passport copy',
          pinned: true,
          folderId: 'fld-personal',
          cardColor: 'blue',
        }),
        createDocumentTab({
          id: 'doc-fsd',
          title: 'FSD Notes',
          content: 'Frontend (UserInterface) HTML, CSS, React 19, TypeScript, Vite',
          savedContent: 'Frontend (UserInterface) HTML, CSS, React 19, TypeScript, Vite',
          pinned: true,
          folderId: 'fld-study',
          cardColor: 'pink',
        }),
        createDocumentTab({
          id: 'doc-travel',
          title: 'Daily Checklist',
          content: 'Exercise, Reading, Code review, Hydration',
          savedContent: 'Exercise, Reading, Code review, Hydration',
          pinned: true,
          folderId: 'fld-countries',
          cardColor: 'yellow',
        }),
      ];

      for (const d of starterDocs) {
        await this.docsRepo.saveDocument(d);
      }
      tabs = starterDocs;
    }

    const activeTabs = tabs.filter((t) => !t.deletedAt);
    const fallbackPool = activeTabs.length > 0 ? activeTabs : tabs;
    const activeTabId = (await this.prefsRepo.loadActiveTabId()) ?? fallbackPool[0].id;
    const settings = await this.prefsRepo.loadSettings();

    return {
      tabs,
      folders,
      todos,
      activeTabId: fallbackPool.some((t) => t.id === activeTabId) ? activeTabId : fallbackPool[0].id,
      settings,
    };
  }

  async saveTodo(todo: TodoItem): Promise<void> {
    if (this.docsRepo.saveTodo) {
      await this.docsRepo.saveTodo(todo);
    }
  }

  async deleteTodo(todoId: string): Promise<void> {
    if (this.docsRepo.deleteTodo) {
      await this.docsRepo.deleteTodo(todoId);
    }
  }

  async exportWorkspaceBackup(payload: Omit<WorkspaceBackupData, 'app' | 'version' | 'exportedAt'>): Promise<{
    fileName: string;
    cancelled: boolean;
  }> {
    const now = new Date();
    const stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const suggestedName = `NotePad-Studio-Backup-${stamp}.json`;
    const backup: WorkspaceBackupData = {
      app: 'notepad-studio',
      version: 1,
      exportedAt: now.getTime(),
      ...payload,
    };
    const res = await this.fileSystem.exportFile(
      'workspace-backup',
      suggestedName,
      JSON.stringify(backup, null, 2),
      true,
    );
    return { fileName: res.title, cancelled: res.cancelled };
  }

  async importWorkspaceBackup(): Promise<WorkspaceBackupData | null> {
    const imported = await this.fileSystem.pickAndReadFile();
    if (!imported) return null;
    const backup = parseWorkspaceBackup(imported.content);
    for (const folder of backup.folders) {
      await this.docsRepo.saveFolder(folder);
    }
    for (const tab of backup.tabs) {
      await this.docsRepo.saveDocument(tab);
    }
    if (this.docsRepo.saveTodo) {
      for (const todo of backup.todos) {
        await this.docsRepo.saveTodo(todo);
      }
    }
    return backup;
  }

  async saveFolder(folder: NoteFolder): Promise<void> {
    await this.docsRepo.saveFolder(folder);
  }

  async deleteFolder(folderId: string): Promise<void> {
    await this.docsRepo.deleteFolder(folderId);
  }

  async saveDocument(tab: DocumentTab, exportToDevice = false, forceSaveAs = false): Promise<DocumentTab> {
    const validation = validateDocument(tab);
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    let nextTitle = tab.title;
    if (exportToDevice) {
      const exported = await this.fileSystem.exportFile(tab.id, tab.title, tab.content, forceSaveAs);
      if (exported.cancelled) {
        return tab;
      }
      nextTitle = exported.title;
    }

    const saved: DocumentTab = {
      ...tab,
      title: nextTitle,
      savedContent: tab.content,
      updatedAt: Date.now(),
    };

    await this.docsRepo.saveDocument(saved);
    return saved;
  }

  async openFromFilePicker(): Promise<DocumentTab | null> {
    const imported = await this.fileSystem.pickAndReadFile();
    if (!imported) return null;

    const doc = createDocumentTab({
      title: imported.title,
      content: imported.content,
      savedContent: imported.content,
    });
    await this.docsRepo.saveDocument(doc);
    return doc;
  }

  async deleteDocument(tabId: string): Promise<void> {
    this.fileSystem.clearHandle(tabId);
    await this.docsRepo.deleteDocument(tabId);
  }

  async renameDocument(tab: DocumentTab, nextTitle: string): Promise<DocumentTab> {
    const trimmed = nextTitle.trim();
    if (!trimmed) throw new Error('Document title cannot be empty.');
    const updated = { ...tab, title: trimmed, updatedAt: Date.now() };
    await this.docsRepo.saveDocument(updated);
    return updated;
  }
}
