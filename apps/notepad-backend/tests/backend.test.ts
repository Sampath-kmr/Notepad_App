import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAppServer } from '../src/app.module';

describe('@notepad/backend', () => {
  const server = createAppServer();
  let baseUrl = '';

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('handles health, sync, list, and delete endpoints', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = (await healthRes.json()) as { status: string; service: string };
    expect(health.status).toBe('ok');
    expect(health.service).toBe('notepad-backend');

    const syncRes = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        notes: [
          {
            id: 'doc-1',
            title: 'SyncTest.txt',
            content: 'Hello from backend test',
            lineEnding: 'LF',
            updatedAt: Date.now(),
          },
        ],
      }),
    });
    const syncData = (await syncRes.json()) as { synced: number };
    expect(syncData.synced).toBe(1);

    const listRes = await fetch(`${baseUrl}/api/notes`);
    const listData = (await listRes.json()) as { notes: Array<{ id: string; title: string }> };
    expect(listData.notes).toHaveLength(1);
    expect(listData.notes[0].title).toBe('SyncTest.txt');

    const delRes = await fetch(`${baseUrl}/api/notes/doc-1`, { method: 'DELETE' });
    expect(delRes.status).toBe(200);
  });
});
