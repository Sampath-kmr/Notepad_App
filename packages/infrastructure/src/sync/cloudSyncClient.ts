import {
  createDocumentTab,
  createNoteFolder,
  createTodoItem,
  type DocumentTab,
  type FolderColor,
  type NoteFolder,
  type TodoItem,
} from '@notepad/core';
import type { LineEnding } from '@notepad/shared';

export interface SyncDocumentPayload {
  id: string;
  title: string;
  content: string;
  lineEnding: LineEnding;
  pinned?: boolean;
  folderId?: string | null;
  cardColor?: FolderColor;
  createdAt?: number;
  updatedAt: number;
  deletedAt?: number | null;
}

export interface SyncFolderPayload {
  id: string;
  name: string;
  color: FolderColor;
  parentId?: string | null;
  createdAt: number;
}

export interface SyncTodoPayload {
  id: string;
  text: string;
  completed: boolean;
  dueLabel?: string;
  dueAt?: number | null;
  remindedAt?: number | null;
  overdue?: boolean;
  color: FolderColor;
  createdAt: number;
  updatedAt?: number;
  deletedAt?: number | null;
}

export interface CloudSyncResponse {
  synced: number;
  serverTime: number;
  notes: SyncDocumentPayload[];
  folders?: SyncFolderPayload[];
  todos?: SyncTodoPayload[];
}

export interface CloudSyncClientOptions {
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

const DEFAULT_SYNC_TIMEOUT_MS = 6500;

export function normalizeSyncServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+/i.test(trimmed)) {
    throw new Error('Enter a valid http:// or https:// sync server URL.');
  }
  return trimmed;
}

export class CloudSyncClient {
  private readonly fetchFn: typeof fetch | null;
  private readonly timeoutMs: number;

  constructor(options: CloudSyncClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
    this.timeoutMs = options.timeoutMs ?? DEFAULT_SYNC_TIMEOUT_MS;
  }

  private async requestJson<T>(
    url: string,
    init: RequestInit = {},
  ): Promise<T> {
    if (!this.fetchFn) {
      throw new Error('Fetch API is unavailable in this environment.');
    }
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer =
      controller && typeof setTimeout === 'function'
        ? setTimeout(() => controller.abort(), this.timeoutMs)
        : null;

    try {
      const response = await this.fetchFn(url, {
        ...init,
        signal: controller?.signal,
      });
      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || `Sync server returned HTTP ${response.status}.`);
      }
      return (await response.json()) as T;
    } finally {
      if (timer !== null && typeof clearTimeout === 'function') {
        clearTimeout(timer);
      }
    }
  }

  async checkHealth(serverUrl: string): Promise<{ ok: boolean; service: string }> {
    const base = normalizeSyncServerUrl(serverUrl);
    const data = await this.requestJson<{ status?: string; service?: string }>(`${base}/api/health`);
    return {
      ok: data.status === 'ok',
      service: data.service ?? 'notepad-backend',
    };
  }

  async syncWorkspace(params: {
    serverUrl: string;
    syncKey: string;
    tabs: DocumentTab[];
    folders: NoteFolder[];
    todos: TodoItem[];
  }): Promise<{
    synced: number;
    serverTime: number;
    tabs: DocumentTab[];
    folders: NoteFolder[];
    todos: TodoItem[];
  }> {
    const base = normalizeSyncServerUrl(params.serverUrl);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const key = params.syncKey.trim();
    if (key) {
      headers['X-Sync-Key'] = key;
    }

    const payload = {
      notes: params.tabs.map<SyncDocumentPayload>((tab) => ({
        id: tab.id,
        title: tab.title,
        content: tab.content,
        lineEnding: tab.lineEnding,
        pinned: tab.pinned,
        folderId: tab.folderId,
        cardColor: tab.cardColor,
        createdAt: tab.createdAt,
        updatedAt: tab.updatedAt,
        deletedAt: tab.deletedAt ?? null,
      })),
      folders: params.folders.map<SyncFolderPayload>((f) => ({
        id: f.id,
        name: f.name,
        color: f.color,
        parentId: f.parentId,
        createdAt: f.createdAt,
      })),
      todos: params.todos.map<SyncTodoPayload>((t) => ({
        id: t.id,
        text: t.text,
        completed: t.completed,
        dueLabel: t.dueLabel,
        dueAt: t.dueAt ?? null,
        remindedAt: t.remindedAt ?? null,
        overdue: t.overdue,
        color: t.color,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt ?? t.createdAt,
        deletedAt: t.deletedAt ?? null,
      })),
    };

    const res = await this.requestJson<CloudSyncResponse>(`${base}/api/sync`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    const localTabMap = new Map(params.tabs.map((t) => [t.id, t]));
    const mergedTabs: DocumentTab[] = (res.notes ?? []).map((remote) => {
      const local = localTabMap.get(remote.id);
      if (local && local.updatedAt > remote.updatedAt) {
        return local;
      }
      return createDocumentTab({
        id: remote.id,
        title: remote.title,
        content: remote.content,
        savedContent: remote.content,
        lineEnding: remote.lineEnding === 'CRLF' ? 'CRLF' : 'LF',
        pinned: Boolean(remote.pinned),
        folderId: remote.folderId ?? null,
        cardColor: remote.cardColor ?? local?.cardColor ?? 'yellow',
        createdAt: remote.createdAt ?? local?.createdAt ?? remote.updatedAt,
        updatedAt: remote.updatedAt,
        deletedAt: remote.deletedAt ?? null,
        cursorOffset: local?.cursorOffset ?? 0,
      });
    });

    const mergedFolders: NoteFolder[] = (res.folders ?? []).map((f) =>
      createNoteFolder({
        id: f.id,
        name: f.name,
        color: f.color ?? 'yellow',
        parentId: f.parentId ?? null,
        createdAt: f.createdAt,
      }),
    );

    const mergedTodos: TodoItem[] = (res.todos ?? []).map((t) =>
      createTodoItem(t.text, t.id, {
        completed: Boolean(t.completed),
        dueLabel: t.dueLabel,
        dueAt: t.dueAt ?? null,
        remindedAt: t.remindedAt ?? null,
        overdue: Boolean(t.overdue),
        color: t.color ?? 'blue',
        createdAt: t.createdAt,
        updatedAt: t.updatedAt ?? t.createdAt,
        deletedAt: t.deletedAt ?? null,
      }),
    );

    return {
      synced: res.synced ?? mergedTabs.length,
      serverTime: res.serverTime ?? Date.now(),
      tabs: mergedTabs.length > 0 ? mergedTabs : params.tabs,
      folders: res.folders ? mergedFolders : params.folders,
      todos: res.todos ? mergedTodos : params.todos,
    };
  }
}
