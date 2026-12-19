import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
export class MemoryNotesRepository {
    store = new Map();
    findAll() {
        return Array.from(this.store.values()).sort((a, b) => b.updatedAt - a.updatedAt);
    }
    upsertMany(notes) {
        for (const incoming of notes) {
            const existing = this.store.get(incoming.id);
            if (!existing || incoming.updatedAt >= existing.updatedAt) {
                this.store.set(incoming.id, incoming);
            }
        }
        return this.findAll();
    }
    deleteById(id) {
        return this.store.delete(id);
    }
}
export class FileNotesRepository {
    filePath;
    memory = new MemoryNotesRepository();
    constructor(filePath) {
        this.filePath = filePath;
        this.hydrate();
    }
    hydrate() {
        try {
            if (!existsSync(this.filePath))
                return;
            const parsed = JSON.parse(readFileSync(this.filePath, 'utf8'));
            if (Array.isArray(parsed))
                this.memory.upsertMany(parsed);
        }
        catch {
            // ignore corrupt file on boot
        }
    }
    flush() {
        mkdirSync(dirname(this.filePath), { recursive: true });
        writeFileSync(this.filePath, JSON.stringify(this.memory.findAll(), null, 2), 'utf8');
    }
    findAll() {
        return this.memory.findAll();
    }
    upsertMany(notes) {
        const updated = this.memory.upsertMany(notes);
        this.flush();
        return updated;
    }
    deleteById(id) {
        const deleted = this.memory.deleteById(id);
        if (deleted)
            this.flush();
        return deleted;
    }
}
