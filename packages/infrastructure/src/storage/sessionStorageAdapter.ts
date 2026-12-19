export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryKeyValueStorage implements KeyValueStorage {
  private readonly store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
}

export function getDefaultWebStorage(): KeyValueStorage {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return new MemoryKeyValueStorage();
}

export class SessionStorageAdapter {
  constructor(
    private readonly storage: KeyValueStorage = getDefaultWebStorage(),
    private readonly prefix = 'notepad_studio_session:',
  ) {}

  getString(key: string): string | null {
    try {
      return this.storage.getItem(this.prefix + key);
    } catch {
      return null;
    }
  }

  setString(key: string, value: string): boolean {
    try {
      this.storage.setItem(this.prefix + key, value);
      return true;
    } catch {
      return false;
    }
  }

  getJSON<T>(key: string): T | null {
    const raw = this.getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  setJSON<T>(key: string, value: T): boolean {
    return this.setString(key, JSON.stringify(value));
  }

  remove(key: string): void {
    try {
      this.storage.removeItem(this.prefix + key);
    } catch {
      // ignore
    }
  }
}
