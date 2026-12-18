import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface SyncDocumentDTO {
  id: string;
  title: string;
  content: string;
  lineEnding: 'LF' | 'CRLF';
  pinned?: boolean;
  updatedAt: number;
}

export interface NotesRepository {
  findAll(): SyncDocumentDTO[];
  upsertMany(notes: SyncDocumentDTO[]): SyncDocumentDTO[];
  deleteById(id: string): boolean;
}

export class MemoryNotesRepository implements NotesRepository {
  private readonly store = new Map<string, SyncDocumentDTO>();

  findAll(): SyncDocumentDTO[] {
    return Array.from(this.store.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  upsertMany(notes: SyncDocumentDTO[]): SyncDocumentDTO[] {
    for (const incoming of notes) {
      const existing = this.store.get(incoming.id);
      if (!existing || incoming.updatedAt >= existing.updatedAt) {
        this.store.set(incoming.id, incoming);
      }
    }
    return this.findAll();
  }

  deleteById(id: string): boolean {
    return this.store.delete(id);
  }
}

export class FileNotesRepository implements NotesRepository {
  private readonly memory = new MemoryNotesRepository();

  constructor(private readonly filePath: string) {
    this.hydrate();
  }

  private hydrate(): void {
    try {
      if (!existsSync(this.filePath)) return;
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as SyncDocumentDTO[];
      if (Array.isArray(parsed)) this.memory.upsertMany(parsed);
    } catch {
      // ignore corrupt file on boot
    }
  }

  private flush(): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, JSON.stringify(this.memory.findAll(), null, 2), 'utf8');
  }

  findAll(): SyncDocumentDTO[] {
    return this.memory.findAll();
  }

  upsertMany(notes: SyncDocumentDTO[]): SyncDocumentDTO[] {
    const updated = this.memory.upsertMany(notes);
    this.flush();
    return updated;
  }

  deleteById(id: string): boolean {
    const deleted = this.memory.deleteById(id);
    if (deleted) this.flush();
    return deleted;
  }
}
