import type {
  NotesRepository,
  SyncDocumentDTO,
  SyncFolderDTO,
  SyncTodoDTO,
  WorkspaceSnapshotDTO,
} from './notes.repository.js';

export class NotesService {
  constructor(private readonly repo: NotesRepository) {}

  listNotes(namespace = 'default'): SyncDocumentDTO[] {
    return this.repo.findAll(namespace);
  }

  getWorkspace(namespace = 'default'): WorkspaceSnapshotDTO {
    if (this.repo.findWorkspace) {
      return this.repo.findWorkspace(namespace);
    }
    return {
      notes: this.repo.findAll(namespace),
      folders: [],
      todos: [],
    };
  }

  syncNotes(
    notes: SyncDocumentDTO[],
    extras?: { folders?: SyncFolderDTO[]; todos?: SyncTodoDTO[] },
    namespace = 'default',
  ): {
    synced: number;
    serverTime: number;
    notes: SyncDocumentDTO[];
    folders: SyncFolderDTO[];
    todos: SyncTodoDTO[];
  } {
    const validNotes = notes.filter(
      (n) =>
        typeof n.id === 'string' &&
        n.id.trim().length > 0 &&
        typeof n.title === 'string' &&
        typeof n.content === 'string',
    );
    const validFolders = (extras?.folders ?? []).filter(
      (f) =>
        typeof f.id === 'string' &&
        f.id.trim().length > 0 &&
        typeof f.name === 'string',
    );
    const validTodos = (extras?.todos ?? []).filter(
      (t) =>
        typeof t.id === 'string' &&
        t.id.trim().length > 0 &&
        typeof t.text === 'string',
    );

    const snapshot = this.repo.syncWorkspace
      ? this.repo.syncWorkspace(
          {
            notes: validNotes,
            folders: extras?.folders ? validFolders : undefined,
            todos: extras?.todos ? validTodos : undefined,
          },
          namespace,
        )
      : {
          notes: this.repo.upsertMany(validNotes, namespace),
          folders: [],
          todos: [],
        };

    return {
      synced: validNotes.length,
      serverTime: Date.now(),
      notes: snapshot.notes,
      folders: snapshot.folders,
      todos: snapshot.todos,
    };
  }

  removeNote(id: string, namespace = 'default'): boolean {
    return this.repo.deleteById(id, namespace);
  }
}
