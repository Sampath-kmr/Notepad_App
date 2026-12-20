import { describe, expect, it, vi } from 'vitest';
import { createDocumentTab } from '@notepad/core';
import {
  CapacitorNativePlatformAdapter,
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

  it('checks GitHub releases for newer Android APKs and fails silently offline', async () => {
    const webAdapter = new CapacitorNativePlatformAdapter({
      isNativeAndroidOverride: () => false,
      fetchFn: vi.fn() as unknown as typeof fetch,
    });
    expect(await webAdapter.checkForApkUpdate('1.4')).toBeNull();

    const newerFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        tag_name: 'v1.5',
        body: '- Added APK update popup\n- Smoother To-do button animation',
        html_url: 'https://github.com/Sampath-kmr/Notepad_App/releases/tag/v1.5',
        assets: [
          {
            name: 'NotePad-Studio.apk',
            browser_download_url:
              'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.5/NotePad-Studio.apk',
          },
        ],
      }),
    });
    const androidAdapter = new CapacitorNativePlatformAdapter({
      isNativeAndroidOverride: () => true,
      fetchFn: newerFetch as unknown as typeof fetch,
    });

    const update = await androidAdapter.checkForApkUpdate('1.4');
    expect(update).toEqual({
      version: '1.5',
      downloadUrl:
        'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.5/NotePad-Studio.apk',
      releaseUrl: 'https://github.com/Sampath-kmr/Notepad_App/releases/tag/v1.5',
      notes: ['Added APK update popup', 'Smoother To-do button animation'],
    });
    expect(await androidAdapter.checkForApkUpdate('1.5')).toBeNull();

    const offlineAdapter = new CapacitorNativePlatformAdapter({
      isNativeAndroidOverride: () => true,
      fetchFn: vi.fn().mockRejectedValue(new Error('Network offline')) as unknown as typeof fetch,
    });
    expect(await offlineAdapter.checkForApkUpdate('1.4')).toBeNull();
  });

  it('downloads and triggers native APK installer with progress updates and safe fallback', async () => {
    const removeListener = vi.fn().mockResolvedValue(undefined);
    let capturedListener: ((ev: { progress: number | null; status: 'downloading' | 'installing' }) => void) | null = null;
    const adapter = new CapacitorNativePlatformAdapter({
      isNativeAndroidOverride: () => true,
      apkUpdaterOverride: {
        addListener: vi.fn(async (_event, listener) => {
          capturedListener = listener;
          return { remove: removeListener };
        }),
        downloadAndInstall: vi.fn(async () => {
          capturedListener?.({ progress: 50, status: 'downloading' });
          capturedListener?.({ progress: 100, status: 'installing' });
          return { started: true };
        }),
      },
    });

    const events: Array<{ progress: number | null; status: 'downloading' | 'installing' }> = [];
    const started = await adapter.downloadAndInstallApk(
      'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.7/NotePad-Studio.apk',
      (ev) => events.push(ev),
    );
    expect(started).toBe(true);
    expect(events).toEqual([
      { progress: 50, status: 'downloading' },
      { progress: 100, status: 'installing' },
    ]);
    expect(removeListener).toHaveBeenCalledTimes(1);

    const failingAdapter = new CapacitorNativePlatformAdapter({
      isNativeAndroidOverride: () => true,
      apkUpdaterOverride: {
        addListener: vi.fn().mockResolvedValue({ remove: removeListener }),
        downloadAndInstall: vi.fn().mockRejectedValue(new Error('Installer failed')),
      },
    });
    expect(
      await failingAdapter.downloadAndInstallApk(
        'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.7/NotePad-Studio.apk',
      ),
    ).toBe(false);
    expect(await failingAdapter.downloadAndInstallApk('http://insecure.example.com/app.apk')).toBe(false);
  });
});
