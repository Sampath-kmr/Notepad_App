import { generateId, type LineEnding } from '@notepad/shared';

export interface HistorySnapshot {
  content: string;
  cursorOffset: number;
}

export type FolderColor = 'yellow' | 'blue' | 'pink' | 'green' | 'purple';

export interface NoteFolder {
  id: string;
  name: string;
  color: FolderColor;
  parentId: string | null;
  createdAt: number;
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  dueLabel?: string;
  dueAt?: number | null;
  remindedAt?: number | null;
  overdue?: boolean;
  color: FolderColor;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number | null;
}

export interface DocumentTab {
  id: string;
  title: string;
  content: string;
  savedContent: string;
  cursorOffset: number;
  lineEnding: LineEnding;
  pinned: boolean;
  folderId: string | null;
  cardColor: FolderColor;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number | null;
  undoStack: HistorySnapshot[];
  redoStack: HistorySnapshot[];
}

export interface DocumentValidationResult {
  valid: boolean;
  errors: string[];
}

export function createTodoItem(
  text: string,
  id?: string,
  options?: {
    dueLabel?: string;
    dueAt?: number | null;
    remindedAt?: number | null;
    overdue?: boolean;
    color?: FolderColor;
    completed?: boolean;
    createdAt?: number;
    updatedAt?: number;
    deletedAt?: number | null;
  },
): TodoItem {
  const palette: FolderColor[] = ['blue', 'green', 'yellow', 'pink'];
  const now = options?.createdAt ?? Date.now();
  return {
    id: id ?? generateId(),
    text: text.trim(),
    completed: options?.completed ?? false,
    dueLabel: options?.dueLabel,
    dueAt: options?.dueAt ?? null,
    remindedAt: options?.remindedAt ?? null,
    overdue: options?.overdue ?? false,
    color: options?.color ?? palette[now % palette.length],
    createdAt: now,
    updatedAt: options?.updatedAt ?? now,
    deletedAt: options?.deletedAt ?? null,
  };
}

export function createNoteFolder(partial: Partial<NoteFolder> & { name: string }): NoteFolder {
  return {
    id: partial.id ?? generateId(),
    name: partial.name.trim() || 'New Folder',
    color: partial.color ?? 'yellow',
    parentId: partial.parentId ?? null,
    createdAt: partial.createdAt ?? Date.now(),
  };
}

const CARD_COLOR_CYCLE: FolderColor[] = ['yellow', 'pink', 'blue', 'green'];

export function createDocumentTab(partial?: Partial<DocumentTab>): DocumentTab {
  const content = partial?.content ?? '';
  const now = Date.now();
  return {
    id: partial?.id ?? generateId(),
    title: partial?.title ?? 'Untitled.txt',
    content,
    savedContent: partial?.savedContent ?? content,
    cursorOffset: partial?.cursorOffset ?? 0,
    lineEnding: partial?.lineEnding ?? (content.includes('\r\n') ? 'CRLF' : 'LF'),
    pinned: partial?.pinned ?? false,
    folderId: partial?.folderId ?? null,
    cardColor: partial?.cardColor ?? CARD_COLOR_CYCLE[now % CARD_COLOR_CYCLE.length],
    createdAt: partial?.createdAt ?? now,
    updatedAt: partial?.updatedAt ?? now,
    deletedAt: partial?.deletedAt ?? null,
    undoStack: partial?.undoStack ?? [],
    redoStack: partial?.redoStack ?? [],
  };
}

export function isTabDirty(tab: DocumentTab): boolean {
  return tab.content !== tab.savedContent;
}

export function validateDocument(tab: Pick<DocumentTab, 'id' | 'title' | 'content'>): DocumentValidationResult {
  const errors: string[] = [];
  if (!tab.id || tab.id.trim().length === 0) {
    errors.push('Document ID is required.');
  }
  if (!tab.title || tab.title.trim().length === 0) {
    errors.push('Document title cannot be empty.');
  }
  if (typeof tab.content !== 'string') {
    errors.push('Document content must be a string.');
  }
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function normalizeLineEndings(content: string, lineEnding: LineEnding): string {
  return lineEnding === 'CRLF'
    ? content.replace(/\r?\n/g, '\r\n')
    : content.replace(/\r\n/g, '\n');
}

export type FolderFilter = 'all' | 'uncategorized' | 'trash' | string;

export function getDescendantFolderIds(folderId: string, folders: NoteFolder[]): Set<string> {
  const result = new Set<string>([folderId]);
  let added = true;
  while (added) {
    added = false;
    for (const f of folders) {
      if (f.parentId && result.has(f.parentId) && !result.has(f.id)) {
        result.add(f.id);
        added = true;
      }
    }
  }
  return result;
}

export function filterDocumentsByFolder(
  tabs: DocumentTab[],
  filter: FolderFilter,
  folders: NoteFolder[],
): DocumentTab[] {
  if (filter === 'trash') {
    return tabs.filter((t) => Boolean(t.deletedAt));
  }
  const active = tabs.filter((t) => !t.deletedAt);
  if (filter === 'all') return active;
  if (filter === 'uncategorized') return active.filter((t) => !t.folderId);
  const allowed = getDescendantFolderIds(filter, folders);
  return active.filter((t) => t.folderId !== null && allowed.has(t.folderId));
}

export function countDocumentsInFolder(
  tabs: DocumentTab[],
  filter: FolderFilter,
  folders: NoteFolder[],
): number {
  return filterDocumentsByFolder(tabs, filter, folders).length;
}

export function buildSearchSnippet(content: string, query: string, maxLength = 96): string {
  const trimmedQuery = query.trim();
  if (trimmedQuery) {
    const lower = content.toLowerCase();
    const idx = lower.indexOf(trimmedQuery.toLowerCase());
    if (idx !== -1) {
      const start = Math.max(0, idx - 26);
      const end = Math.min(content.length, start + maxLength);
      const slice = content.slice(start, end).replace(/\s+/g, ' ').trim();
      const prefix = start > 0 ? '…' : '';
      const suffix = end < content.length ? '…' : '';
      return `${prefix}${slice}${suffix}`;
    }
  }

  return (
    content
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 0 && !l.startsWith('#')) ?? 'No additional text'
  );
}

export interface WorkspaceBackupData {
  app: 'notepad-studio';
  version: 1;
  exportedAt: number;
  profileName?: string;
  tabs: DocumentTab[];
  folders: NoteFolder[];
  todos: TodoItem[];
  settings?: Record<string, unknown>;
}

export function parseWorkspaceBackup(rawJson: string): WorkspaceBackupData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Backup file format is invalid.');
  }

  const record = parsed as Record<string, unknown>;
  const rawTabs = Array.isArray(record.tabs) ? record.tabs : null;
  if (!rawTabs) {
    throw new Error('Backup file is missing notes data.');
  }

  const tabs: DocumentTab[] = rawTabs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) =>
      createDocumentTab({
        id: typeof item.id === 'string' ? item.id : undefined,
        title: typeof item.title === 'string' ? item.title : 'Untitled.txt',
        content: typeof item.content === 'string' ? item.content : '',
        savedContent:
          typeof item.savedContent === 'string'
            ? item.savedContent
            : typeof item.content === 'string'
              ? item.content
              : '',
        cursorOffset: typeof item.cursorOffset === 'number' ? item.cursorOffset : 0,
        lineEnding: item.lineEnding === 'CRLF' ? 'CRLF' : 'LF',
        pinned: Boolean(item.pinned),
        folderId: typeof item.folderId === 'string' ? item.folderId : null,
        cardColor:
          item.cardColor === 'blue' ||
          item.cardColor === 'pink' ||
          item.cardColor === 'green' ||
          item.cardColor === 'purple'
            ? item.cardColor
            : 'yellow',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
        deletedAt: typeof item.deletedAt === 'number' ? item.deletedAt : null,
      }),
    );

  const rawFolders = Array.isArray(record.folders) ? record.folders : [];
  const folders: NoteFolder[] = rawFolders
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) =>
      createNoteFolder({
        id: typeof item.id === 'string' ? item.id : undefined,
        name: typeof item.name === 'string' ? item.name : 'Folder',
        color:
          item.color === 'blue' ||
          item.color === 'pink' ||
          item.color === 'green' ||
          item.color === 'purple'
            ? item.color
            : 'yellow',
        parentId: typeof item.parentId === 'string' ? item.parentId : null,
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
      }),
    );

  const rawTodos = Array.isArray(record.todos) ? record.todos : [];
  const todos: TodoItem[] = rawTodos
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item && typeof item === 'object' && typeof item.text === 'string' && item.text.trim()),
    )
    .map((item) =>
      createTodoItem(String(item.text), typeof item.id === 'string' ? item.id : undefined, {
        completed: Boolean(item.completed),
        dueLabel: typeof item.dueLabel === 'string' ? item.dueLabel : undefined,
        dueAt: typeof item.dueAt === 'number' ? item.dueAt : null,
        remindedAt: typeof item.remindedAt === 'number' ? item.remindedAt : null,
        overdue: Boolean(item.overdue),
        color:
          item.color === 'blue' ||
          item.color === 'pink' ||
          item.color === 'green' ||
          item.color === 'purple'
            ? item.color
            : 'blue',
        createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
        deletedAt: typeof item.deletedAt === 'number' ? item.deletedAt : null,
      }),
    );

  return {
    app: 'notepad-studio',
    version: 1,
    exportedAt: typeof record.exportedAt === 'number' ? record.exportedAt : Date.now(),
    profileName: typeof record.profileName === 'string' ? record.profileName : undefined,
    tabs,
    folders,
    todos,
    settings:
      record.settings && typeof record.settings === 'object'
        ? (record.settings as Record<string, unknown>)
        : undefined,
  };
}
