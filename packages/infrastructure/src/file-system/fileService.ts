import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { FileSystemPort, ImportedFile } from '@notepad/application';

interface WindowWithFilePicker extends Window {
  showOpenFilePicker?: (options?: {
    multiple?: boolean;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandle[]>;
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description?: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandle>;
}

const FILE_TYPES = [
  {
    description: 'Text & Markdown Files',
    accept: {
      'text/plain': ['.txt', '.md', '.log', '.csv', '.json', '.js', '.ts'],
    },
  },
];

export class CapacitorFileSystemService implements FileSystemPort {
  private readonly handleRegistry = new Map<string, FileSystemFileHandle>();

  clearHandle(tabId: string): void {
    this.handleRegistry.delete(tabId);
  }

  async pickAndReadFile(): Promise<ImportedFile | null> {
    const win = window as WindowWithFilePicker;

    if (!Capacitor.isNativePlatform() && typeof win.showOpenFilePicker === 'function') {
      try {
        const [handle] = await win.showOpenFilePicker({ multiple: false, types: FILE_TYPES });
        if (!handle) return null;
        const file = await handle.getFile();
        return { title: file.name, content: await file.text() };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return null;
      }
    }

    // Universal input file picker (works across WebView on Android and Desktop browsers)
    return new Promise<ImportedFile | null>((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.txt,.md,.log,.json,.csv,text/*';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return resolve(null);
        resolve({ title: file.name, content: await file.text() });
      };
      input.oncancel = () => resolve(null);
      input.click();
    });
  }

  async exportFile(
    tabId: string,
    title: string,
    content: string,
    forceSaveAs = false,
  ): Promise<{ title: string; cancelled: boolean }> {
    const safeName = title || 'Untitled.txt';

    if (Capacitor.isNativePlatform()) {
      try {
        await Filesystem.writeFile({
          path: `NotePadStudio/${safeName}`,
          data: content,
          directory: Directory.Documents,
          encoding: Encoding.UTF8,
          recursive: true,
        });
        return { title: safeName, cancelled: false };
      } catch {
        // fallback below
      }
    }

    const win = window as WindowWithFilePicker;
    let handle = forceSaveAs ? undefined : this.handleRegistry.get(tabId);

    if (handle) {
      try {
        const writable = await handle.createWritable();
        await writable.write(content);
        await writable.close();
        return { title: handle.name, cancelled: false };
      } catch {
        handle = undefined;
      }
    }

    if (typeof win.showSaveFilePicker === 'function') {
      try {
        const picked = await win.showSaveFilePicker({ suggestedName: safeName, types: FILE_TYPES });
        const writable = await picked.createWritable();
        await writable.write(content);
        await writable.close();
        this.handleRegistry.set(tabId, picked);
        return { title: picked.name, cancelled: false };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { title: safeName, cancelled: true };
        }
      }
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = safeName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    return { title: safeName, cancelled: false };
  }
}
