import type { DocumentTab, EditorSettings, NoteFolder, TodoItem } from '@notepad/core';

export interface DocumentRepository {
  initialize(): Promise<void>;
  listDocuments(): Promise<DocumentTab[]>;
  saveDocument(doc: DocumentTab): Promise<void>;
  deleteDocument(id: string): Promise<void>;
  listFolders(): Promise<NoteFolder[]>;
  saveFolder(folder: NoteFolder): Promise<void>;
  deleteFolder(id: string): Promise<void>;
  listTodos?(): Promise<TodoItem[]>;
  saveTodo?(todo: TodoItem): Promise<void>;
  deleteTodo?(id: string): Promise<void>;
}

export interface PreferencesRepository {
  loadSettings(): Promise<EditorSettings | null>;
  saveSettings(settings: EditorSettings): Promise<void>;
  loadActiveTabId(): Promise<string | null>;
  saveActiveTabId(tabId: string): Promise<void>;
}

export interface ImportedFile {
  title: string;
  content: string;
}

export interface FileSystemPort {
  pickAndReadFile(): Promise<ImportedFile | null>;
  exportFile(tabId: string, title: string, content: string, forceSaveAs?: boolean): Promise<{ title: string; cancelled: boolean }>;
  clearHandle(tabId: string): void;
}

export interface ApkUpdateInfo {
  version: string;
  downloadUrl: string;
  releaseUrl: string;
  notes: string[];
}

export interface ApkDownloadProgress {
  progress: number | null;
  status: 'downloading' | 'installing';
}

export interface CloudSyncConfig {
  enabled: boolean;
  serverUrl: string;
  syncKey: string;
  lastSyncedAt: number | null;
}

export interface NativePlatformPort {
  isNativeAndroid(): boolean;
  shareDocument(title: string, content: string): Promise<boolean>;
  registerBackButton(handler: () => boolean): () => void;
  checkForApkUpdate(currentVersion: string): Promise<ApkUpdateInfo | null>;
  openExternalUrl(url: string): void;
  downloadAndInstallApk?(
    url: string,
    onProgress?: (progress: ApkDownloadProgress) => void,
  ): Promise<boolean>;
  showReminderNotification?(title: string, body: string, id?: number): Promise<boolean>;
}
