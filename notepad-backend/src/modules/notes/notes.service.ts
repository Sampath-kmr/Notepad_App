import type { NotesRepository, SyncDocumentDTO } from './notes.repository.js';

export class NotesService {
  constructor(private readonly repo: NotesRepository) {}

  listNotes(): SyncDocumentDTO[] {
    return this.repo.findAll();
  }

  syncNotes(notes: SyncDocumentDTO[]): { synced: number; notes: SyncDocumentDTO[] } {
    const valid = notes.filter(
      (n) =>
        typeof n.id === 'string' &&
        n.id.trim().length > 0 &&
        typeof n.title === 'string' &&
        typeof n.content === 'string',
    );
    const updated = this.repo.upsertMany(valid);
    return { synced: valid.length, notes: updated };
  }

  removeNote(id: string): boolean {
    return this.repo.deleteById(id);
  }
}
