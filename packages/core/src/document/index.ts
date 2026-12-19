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
  overdue?: boolean;
  color: FolderColor;
  createdAt: number;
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
  options?: { dueLabel?: string; overdue?: boolean; color?: FolderColor; completed?: boolean },
): TodoItem {
  const palette: FolderColor[] = ['blue', 'green', 'yellow', 'pink'];
  const now = Date.now();
  return {
    id: id ?? generateId(),
    text: text.trim(),
    completed: options?.completed ?? false,
    dueLabel: options?.dueLabel,
    overdue: options?.overdue ?? false,
    color: options?.color ?? palette[now % palette.length],
    createdAt: now,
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

export type FolderFilter = 'all' | 'uncategorized' | string;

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
  if (filter === 'all') return tabs;
  if (filter === 'uncategorized') return tabs.filter((t) => !t.folderId);
  const allowed = getDescendantFolderIds(filter, folders);
  return tabs.filter((t) => t.folderId !== null && allowed.has(t.folderId));
}

export function countDocumentsInFolder(
  tabs: DocumentTab[],
  filter: FolderFilter,
  folders: NoteFolder[],
): number {
  return filterDocumentsByFolder(tabs, filter, folders).length;
}
