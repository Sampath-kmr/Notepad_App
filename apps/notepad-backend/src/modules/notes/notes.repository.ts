import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export interface SyncDocumentDTO {
  id: string;
  title: string;
  content: string;
  lineEnding: 'LF' | 'CRLF';
  pinned?: boolean;
  folderId?: string | null;
  cardColor?: string;
  createdAt?: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface SyncFolderDTO {
  id: string;
  name: string;
  color: string;
  parentId?: string | null;
  createdAt: number;
}

export interface SyncTodoDTO {
  id: string;
  text: string;
  completed: boolean;
  dueLabel?: string;
  dueAt?: number | null;
  remindedAt?: number | null;
  overdue?: boolean;
  color: string;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number | null;
}

export interface WorkspaceSnapshotDTO {
  notes: SyncDocumentDTO[];
  folders: SyncFolderDTO[];
  todos: SyncTodoDTO[];
}

export interface NotesRepository {
  findAll(namespace?: string): SyncDocumentDTO[];
  upsertMany(notes: SyncDocumentDTO[], namespace?: string): SyncDocumentDTO[];
  deleteById(id: string, namespace?: string): boolean;
  findWorkspace?(namespace?: string): WorkspaceSnapshotDTO;
  syncWorkspace?(
    payload: {
      notes: SyncDocumentDTO[];
      folders?: SyncFolderDTO[];
      todos?: SyncTodoDTO[];
    },
    namespace?: string,
  ): WorkspaceSnapshotDTO;
}

interface WorkspaceBucket {
  notes: Map<string, SyncDocumentDTO>;
  folders: Map<string, SyncFolderDTO>;
  todos: Map<string, SyncTodoDTO>;
}

export class MemoryNotesRepository implements NotesRepository {
  private readonly workspaces = new Map<string, WorkspaceBucket>();

  private getBucket(namespace = 'default'): WorkspaceBucket {
    let bucket = this.workspaces.get(namespace);
    if (!bucket) {
      bucket = {
        notes: new Map<string, SyncDocumentDTO>(),
        folders: new Map<string, SyncFolderDTO>(),
        todos: new Map<string, SyncTodoDTO>(),
      };
      this.workspaces.set(namespace, bucket);
    }
    return bucket;
  }

  findAll(namespace = 'default'): SyncDocumentDTO[] {
    return Array.from(this.getBucket(namespace).notes.values()).sort(
      (a, b) => b.updatedAt - a.updatedAt,
    );
  }

  upsertMany(notes: SyncDocumentDTO[], namespace = 'default'): SyncDocumentDTO[] {
    const bucket = this.getBucket(namespace);
    for (const incoming of notes) {
      const existing = bucket.notes.get(incoming.id);
      if (!existing || incoming.updatedAt >= existing.updatedAt) {
        bucket.notes.set(incoming.id, incoming);
      }
    }
    return this.findAll(namespace);
  }

  deleteById(id: string, namespace = 'default'): boolean {
    return this.getBucket(namespace).notes.delete(id);
  }

  findWorkspace(namespace = 'default'): WorkspaceSnapshotDTO {
    const bucket = this.getBucket(namespace);
    return {
      notes: Array.from(bucket.notes.values()).sort((a, b) => b.updatedAt - a.updatedAt),
      folders: Array.from(bucket.folders.values()).sort((a, b) => a.createdAt - b.createdAt),
      todos: Array.from(bucket.todos.values()).sort((a, b) => b.createdAt - a.createdAt),
    };
  }

  syncWorkspace(
    payload: {
      notes: SyncDocumentDTO[];
      folders?: SyncFolderDTO[];
      todos?: SyncTodoDTO[];
    },
    namespace = 'default',
  ): WorkspaceSnapshotDTO {
    const bucket = this.getBucket(namespace);
    this.upsertMany(payload.notes, namespace);

    if (Array.isArray(payload.folders)) {
      for (const incomingFolder of payload.folders) {
        const existing = bucket.folders.get(incomingFolder.id);
        if (!existing || incomingFolder.createdAt >= existing.createdAt) {
          bucket.folders.set(incomingFolder.id, incomingFolder);
        }
      }
    }

    if (Array.isArray(payload.todos)) {
      for (const incomingTodo of payload.todos) {
        const existing = bucket.todos.get(incomingTodo.id);
        const incomingTime = incomingTodo.updatedAt ?? incomingTodo.createdAt;
        const existingTime = existing ? (existing.updatedAt ?? existing.createdAt) : -1;
        if (!existing || incomingTime >= existingTime) {
          bucket.todos.set(incomingTodo.id, incomingTodo);
        }
      }
    }

    return this.findWorkspace(namespace);
  }
}

export class FileNotesRepository implements NotesRepository {
  private readonly memory = new MemoryNotesRepository();
  private readonly loadedNamespaces = new Set<string>();

  constructor(private readonly filePath: string) {}

  private resolveNamespacePath(namespace: string): string {
    if (namespace === 'default') return this.filePath;
    const safeName = namespace.replace(/[^a-zA-Z0-9_-]/g, '');
    return join(dirname(this.filePath), 'workspaces', `${safeName || 'default'}.json`);
  }

  private ensureLoaded(namespace: string): void {
    if (this.loadedNamespaces.has(namespace)) return;
    this.loadedNamespaces.add(namespace);
    const targetPath = this.resolveNamespacePath(namespace);
    try {
      if (!existsSync(targetPath)) return;
      const raw = JSON.parse(readFileSync(targetPath, 'utf8')) as
        | SyncDocumentDTO[]
        | Partial<WorkspaceSnapshotDTO>;
      if (Array.isArray(raw)) {
        this.memory.upsertMany(raw, namespace);
      } else if (raw && typeof raw === 'object') {
        this.memory.syncWorkspace(
          {
            notes: Array.isArray(raw.notes) ? raw.notes : [],
            folders: Array.isArray(raw.folders) ? raw.folders : [],
            todos: Array.isArray(raw.todos) ? raw.todos : [],
          },
          namespace,
        );
      }
    } catch {
      // ignore corrupt file on boot
    }
  }

  private flush(namespace: string): void {
    const targetPath = this.resolveNamespacePath(namespace);
    mkdirSync(dirname(targetPath), { recursive: true });
    const snapshot = this.memory.findWorkspace(namespace);
    const tmpPath = `${targetPath}.tmp`;
    writeFileSync(tmpPath, JSON.stringify(snapshot, null, 2), 'utf8');
    renameSync(tmpPath, targetPath);
  }

  findAll(namespace = 'default'): SyncDocumentDTO[] {
    this.ensureLoaded(namespace);
    return this.memory.findAll(namespace);
  }

  upsertMany(notes: SyncDocumentDTO[], namespace = 'default'): SyncDocumentDTO[] {
    this.ensureLoaded(namespace);
    const updated = this.memory.upsertMany(notes, namespace);
    this.flush(namespace);
    return updated;
  }

  deleteById(id: string, namespace = 'default'): boolean {
    this.ensureLoaded(namespace);
    const deleted = this.memory.deleteById(id, namespace);
    if (deleted) this.flush(namespace);
    return deleted;
  }

  findWorkspace(namespace = 'default'): WorkspaceSnapshotDTO {
    this.ensureLoaded(namespace);
    return this.memory.findWorkspace(namespace);
  }

  syncWorkspace(
    payload: {
      notes: SyncDocumentDTO[];
      folders?: SyncFolderDTO[];
      todos?: SyncTodoDTO[];
    },
    namespace = 'default',
  ): WorkspaceSnapshotDTO {
    this.ensureLoaded(namespace);
    const snapshot = this.memory.syncWorkspace(payload, namespace);
    this.flush(namespace);
    return snapshot;
  }
}
