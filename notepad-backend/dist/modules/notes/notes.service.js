export class NotesService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    listNotes() {
        return this.repo.findAll();
    }
    syncNotes(notes) {
        const valid = notes.filter((n) => typeof n.id === 'string' &&
            n.id.trim().length > 0 &&
            typeof n.title === 'string' &&
            typeof n.content === 'string');
        const updated = this.repo.upsertMany(valid);
        return { synced: valid.length, notes: updated };
    }
    removeNote(id) {
        return this.repo.deleteById(id);
    }
}
