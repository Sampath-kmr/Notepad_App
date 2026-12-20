import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import type { DocumentRepository } from '@notepad/application';
import {
  createDocumentTab,
  createNoteFolder,
  createTodoItem,
  type DocumentTab,
  type FolderColor,
  type NoteFolder,
  type TodoItem,
} from '@notepad/core';
import { SQLITE_DB_NAME, type LineEnding } from '@notepad/shared';
import { SessionStorageAdapter, type KeyValueStorage } from '../storage/sessionStorageAdapter';

const WEB_FALLBACK_DOCS_KEY = 'sqlite_documents_table_v1';
const WEB_FALLBACK_FOLDERS_KEY = 'sqlite_folders_table_v1';
const WEB_FALLBACK_TODOS_KEY = 'sqlite_todos_table_v1';
const LEGACY_TODOS_KEY = 'todos_v1';

interface DocumentRow {
  id: string;
  title: string;
  content: string;
  saved_content: string;
  cursor_offset: number;
  line_ending: string;
  pinned: number;
  folder_id: string | null;
  card_color?: string;
  created_at: number;
  updated_at: number;
  deleted_at?: number | null;
}

interface FolderRow {
  id: string;
  name: string;
  color: string;
  parent_id: string | null;
  created_at: number;
}

interface TodoRow {
  id: string;
  text: string;
  completed: number;
  due_label?: string | null;
  due_at?: number | null;
  reminded_at?: number | null;
  overdue?: number;
  color: string;
  created_at: number;
  updated_at?: number;
  deleted_at?: number | null;
}

function rowToDocument(row: DocumentRow): DocumentTab {
  return createDocumentTab({
    id: row.id,
    title: row.title,
    content: row.content,
    savedContent: row.saved_content,
    cursorOffset: row.cursor_offset,
    lineEnding: (row.line_ending === 'CRLF' ? 'CRLF' : 'LF') as LineEnding,
    pinned: Boolean(row.pinned),
    folderId: row.folder_id ?? null,
    cardColor: (row.card_color as FolderColor) || 'yellow',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at ?? null,
  });
}

function documentToRow(doc: DocumentTab): DocumentRow {
  return {
    id: doc.id,
    title: doc.title,
    content: doc.content,
    saved_content: doc.savedContent,
    cursor_offset: doc.cursorOffset,
    line_ending: doc.lineEnding,
    pinned: doc.pinned ? 1 : 0,
    folder_id: doc.folderId ?? null,
    card_color: doc.cardColor ?? 'yellow',
    created_at: doc.createdAt,
    updated_at: doc.updatedAt,
    deleted_at: doc.deletedAt ?? null,
  };
}

function rowToFolder(row: FolderRow): NoteFolder {
  return createNoteFolder({
    id: row.id,
    name: row.name,
    color: (row.color as FolderColor) || 'yellow',
    parentId: row.parent_id ?? null,
    createdAt: row.created_at,
  });
}

function folderToRow(folder: NoteFolder): FolderRow {
  return {
    id: folder.id,
    name: folder.name,
    color: folder.color,
    parent_id: folder.parentId ?? null,
    created_at: folder.createdAt,
  };
}

function rowToTodo(row: TodoRow): TodoItem {
  return createTodoItem(row.text, row.id, {
    completed: Boolean(row.completed),
    dueLabel: row.due_label ?? undefined,
    dueAt: row.due_at ?? null,
    remindedAt: row.reminded_at ?? null,
    overdue: Boolean(row.overdue),
    color: (row.color as FolderColor) || 'blue',
    createdAt: row.created_at,
    updatedAt: row.updated_at ?? row.created_at,
    deletedAt: row.deleted_at ?? null,
  });
}

function todoToRow(todo: TodoItem): TodoRow {
  return {
    id: todo.id,
    text: todo.text,
    completed: todo.completed ? 1 : 0,
    due_label: todo.dueLabel ?? null,
    due_at: todo.dueAt ?? null,
    reminded_at: todo.remindedAt ?? null,
    overdue: todo.overdue ? 1 : 0,
    color: todo.color ?? 'blue',
    created_at: todo.createdAt,
    updated_at: todo.updatedAt ?? todo.createdAt,
    deleted_at: todo.deletedAt ?? null,
  };
}

/**
 * Offline-first SQLite Document Repository.
 * Uses @capacitor-community/sqlite on native Android/iOS and mirrors the exact
 * relational table contract onto SessionStorageAdapter on Web/Tests.
 */
export class SqliteDocumentRepository implements DocumentRepository {
  private db: SQLiteDBConnection | null = null;
  private initialized = false;
  private readonly fallbackSession: SessionStorageAdapter;

  constructor(webStorage?: KeyValueStorage) {
    this.fallbackSession = new SessionStorageAdapter(webStorage);
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    if (Capacitor.isNativePlatform()) {
      try {
        const sqlite = new SQLiteConnection(CapacitorSQLite);
        const isConn = (await sqlite.isConnection(SQLITE_DB_NAME, false)).result;
        this.db = isConn
          ? await sqlite.retrieveConnection(SQLITE_DB_NAME, false)
          : await sqlite.createConnection(SQLITE_DB_NAME, false, 'no-encryption', 1, false);

        await this.db.open();
        await this.db.execute(`
          CREATE TABLE IF NOT EXISTS folders (
            id TEXT PRIMARY KEY NOT NULL,
            name TEXT NOT NULL,
            color TEXT NOT NULL DEFAULT 'yellow',
            parent_id TEXT,
            created_at INTEGER NOT NULL
          );
          CREATE TABLE IF NOT EXISTS documents (
            id TEXT PRIMARY KEY NOT NULL,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            saved_content TEXT NOT NULL,
            cursor_offset INTEGER NOT NULL DEFAULT 0,
            line_ending TEXT NOT NULL DEFAULT 'LF',
            pinned INTEGER NOT NULL DEFAULT 0,
            folder_id TEXT,
            card_color TEXT NOT NULL DEFAULT 'yellow',
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            deleted_at INTEGER
          );
          CREATE TABLE IF NOT EXISTS todos (
            id TEXT PRIMARY KEY NOT NULL,
            text TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 0,
            due_label TEXT,
            due_at INTEGER,
            reminded_at INTEGER,
            overdue INTEGER NOT NULL DEFAULT 0,
            color TEXT NOT NULL DEFAULT 'blue',
            created_at INTEGER NOT NULL,
            updated_at INTEGER NOT NULL,
            deleted_at INTEGER
          );
        `);
        const migrationStatements = [
          "ALTER TABLE documents ADD COLUMN card_color TEXT NOT NULL DEFAULT 'yellow';",
          'ALTER TABLE documents ADD COLUMN deleted_at INTEGER;',
        ];
        for (const stmt of migrationStatements) {
          try {
            await this.db.execute(stmt);
          } catch {
            // Column already exists on upgraded databases
          }
        }
      } catch {
        this.db = null;
      }
    }

    this.initialized = true;
  }

  async listDocuments(): Promise<DocumentTab[]> {
    await this.initialize();

    if (this.db) {
      const result = await this.db.query(
        'SELECT * FROM documents ORDER BY pinned DESC, updated_at DESC;',
      );
      const rows = (result.values ?? []) as DocumentRow[];
      return rows.map(rowToDocument);
    }

    const rows = this.fallbackSession.getJSON<DocumentRow[]>(WEB_FALLBACK_DOCS_KEY) ?? [];
    return rows
      .slice()
      .sort((a, b) => (b.pinned !== a.pinned ? b.pinned - a.pinned : b.updated_at - a.updated_at))
      .map(rowToDocument);
  }

  async saveDocument(doc: DocumentTab): Promise<void> {
    await this.initialize();
    const row = documentToRow(doc);

    if (this.db) {
      await this.db.run(
        `INSERT INTO documents (id, title, content, saved_content, cursor_offset, line_ending, pinned, folder_id, card_color, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           content = excluded.content,
           saved_content = excluded.saved_content,
           cursor_offset = excluded.cursor_offset,
           line_ending = excluded.line_ending,
           pinned = excluded.pinned,
           folder_id = excluded.folder_id,
           card_color = excluded.card_color,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at;`,
        [
          row.id,
          row.title,
          row.content,
          row.saved_content,
          row.cursor_offset,
          row.line_ending,
          row.pinned,
          row.folder_id,
          row.card_color ?? 'yellow',
          row.created_at,
          row.updated_at,
          row.deleted_at ?? null,
        ],
      );
      return;
    }

    const rows = this.fallbackSession.getJSON<DocumentRow[]>(WEB_FALLBACK_DOCS_KEY) ?? [];
    const next = rows.filter((r) => r.id !== row.id);
    next.push(row);
    this.fallbackSession.setJSON(WEB_FALLBACK_DOCS_KEY, next);
  }

  async deleteDocument(id: string): Promise<void> {
    await this.initialize();

    if (this.db) {
      await this.db.run('DELETE FROM documents WHERE id = ?;', [id]);
      return;
    }

    const rows = this.fallbackSession.getJSON<DocumentRow[]>(WEB_FALLBACK_DOCS_KEY) ?? [];
    this.fallbackSession.setJSON(
      WEB_FALLBACK_DOCS_KEY,
      rows.filter((r) => r.id !== id),
    );
  }

  async listFolders(): Promise<NoteFolder[]> {
    await this.initialize();

    if (this.db) {
      const result = await this.db.query('SELECT * FROM folders ORDER BY created_at ASC;');
      const rows = (result.values ?? []) as FolderRow[];
      return rows.map(rowToFolder);
    }

    const rows = this.fallbackSession.getJSON<FolderRow[]>(WEB_FALLBACK_FOLDERS_KEY) ?? [];
    return rows.slice().sort((a, b) => a.created_at - b.created_at).map(rowToFolder);
  }

  async saveFolder(folder: NoteFolder): Promise<void> {
    await this.initialize();
    const row = folderToRow(folder);

    if (this.db) {
      await this.db.run(
        `INSERT INTO folders (id, name, color, parent_id, created_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           color = excluded.color,
           parent_id = excluded.parent_id;`,
        [row.id, row.name, row.color, row.parent_id, row.created_at],
      );
      return;
    }

    const rows = this.fallbackSession.getJSON<FolderRow[]>(WEB_FALLBACK_FOLDERS_KEY) ?? [];
    const next = rows.filter((r) => r.id !== row.id);
    next.push(row);
    this.fallbackSession.setJSON(WEB_FALLBACK_FOLDERS_KEY, next);
  }

  async deleteFolder(id: string): Promise<void> {
    await this.initialize();

    if (this.db) {
      await this.db.run('UPDATE documents SET folder_id = NULL WHERE folder_id = ?;', [id]);
      await this.db.run('DELETE FROM folders WHERE id = ? OR parent_id = ?;', [id, id]);
      return;
    }

    const folders = this.fallbackSession.getJSON<FolderRow[]>(WEB_FALLBACK_FOLDERS_KEY) ?? [];
    this.fallbackSession.setJSON(
      WEB_FALLBACK_FOLDERS_KEY,
      folders.filter((f) => f.id !== id && f.parent_id !== id),
    );
    const docs = this.fallbackSession.getJSON<DocumentRow[]>(WEB_FALLBACK_DOCS_KEY) ?? [];
    this.fallbackSession.setJSON(
      WEB_FALLBACK_DOCS_KEY,
      docs.map((d) => (d.folder_id === id ? { ...d, folder_id: null } : d)),
    );
  }

  async listTodos(): Promise<TodoItem[]> {
    await this.initialize();

    if (this.db) {
      const result = await this.db.query('SELECT * FROM todos ORDER BY created_at DESC;');
      const rows = (result.values ?? []) as TodoRow[];
      if (rows.length > 0) {
        return rows.map(rowToTodo);
      }
      const legacy = this.fallbackSession.getJSON<TodoItem[]>(LEGACY_TODOS_KEY);
      if (Array.isArray(legacy) && legacy.length > 0) {
        for (const item of legacy) {
          await this.saveTodo(item);
        }
        return legacy;
      }
      return [];
    }

    const rows = this.fallbackSession.getJSON<TodoRow[]>(WEB_FALLBACK_TODOS_KEY) ?? [];
    if (rows.length > 0) {
      return rows.slice().sort((a, b) => b.created_at - a.created_at).map(rowToTodo);
    }

    const legacy = this.fallbackSession.getJSON<TodoItem[]>(LEGACY_TODOS_KEY);
    if (Array.isArray(legacy) && legacy.length > 0) {
      const migrated = legacy.map((item) => todoToRow(item));
      this.fallbackSession.setJSON(WEB_FALLBACK_TODOS_KEY, migrated);
      return legacy;
    }
    return [];
  }

  async saveTodo(todo: TodoItem): Promise<void> {
    await this.initialize();
    const row = todoToRow(todo);

    if (this.db) {
      await this.db.run(
        `INSERT INTO todos (id, text, completed, due_label, due_at, reminded_at, overdue, color, created_at, updated_at, deleted_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           text = excluded.text,
           completed = excluded.completed,
           due_label = excluded.due_label,
           due_at = excluded.due_at,
           reminded_at = excluded.reminded_at,
           overdue = excluded.overdue,
           color = excluded.color,
           updated_at = excluded.updated_at,
           deleted_at = excluded.deleted_at;`,
        [
          row.id,
          row.text,
          row.completed,
          row.due_label ?? null,
          row.due_at ?? null,
          row.reminded_at ?? null,
          row.overdue ?? 0,
          row.color,
          row.created_at,
          row.updated_at ?? row.created_at,
          row.deleted_at ?? null,
        ],
      );
      return;
    }

    const rows = this.fallbackSession.getJSON<TodoRow[]>(WEB_FALLBACK_TODOS_KEY) ?? [];
    const next = rows.filter((r) => r.id !== row.id);
    next.push(row);
    this.fallbackSession.setJSON(WEB_FALLBACK_TODOS_KEY, next);
  }

  async deleteTodo(id: string): Promise<void> {
    await this.initialize();

    if (this.db) {
      await this.db.run('DELETE FROM todos WHERE id = ?;', [id]);
      return;
    }

    const rows = this.fallbackSession.getJSON<TodoRow[]>(WEB_FALLBACK_TODOS_KEY) ?? [];
    this.fallbackSession.setJSON(
      WEB_FALLBACK_TODOS_KEY,
      rows.filter((r) => r.id !== id),
    );
  }
}
