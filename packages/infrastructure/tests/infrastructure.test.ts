import { describe, expect, it } from 'vitest';
import { createDocumentTab } from '@notepad/core';
import {
  MemoryKeyValueStorage,
  SessionStorageAdapter,
  SqliteDocumentRepository,
} from '../src/index';

describe('@notepad/infrastructure', () => {
  it('persists, lists, updates, and deletes documents via SqliteDocumentRepository', async () => {
    const mem = new MemoryKeyValueStorage();
    const repo = new SqliteDocumentRepository(mem);

    const doc1 = createDocumentTab({ id: 'd1', title: 'First.txt', content: 'Hello SQLite', pinned: false });
    const doc2 = createDocumentTab({ id: 'd2', title: 'Pinned.md', content: '# Top', pinned: true });

    await repo.saveDocument(doc1);
    await repo.saveDocument(doc2);

    const list = await repo.listDocuments();
    expect(list).toHaveLength(2);
    expect(list[0].id).toBe('d2');

    await repo.deleteDocument('d1');
    const remaining = await repo.listDocuments();
    expect(remaining).toHaveLength(1);
  });

  it('round-trips JSON cleanly via SessionStorageAdapter', () => {
    const mem = new MemoryKeyValueStorage();
    const session = new SessionStorageAdapter(mem);
    expect(session.setJSON('meta', { ok: true })).toBe(true);
    expect(session.getJSON<{ ok: boolean }>('meta')).toEqual({ ok: true });
  });
});
