import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { Share } from '@capacitor/share';
import type { ApkDownloadProgress, ApkUpdateInfo, NativePlatformPort } from '@notepad/application';
import {
  ANDROID_APK_LATEST_DOWNLOAD_URL,
  GITHUB_RELEASES_API_URL,
  extractReleaseBullets,
  isNewerAppVersion,
  normalizeVersionString,
} from '@notepad/shared';

interface GitHubReleaseAssetPayload {
  name?: string;
  browser_download_url?: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  body?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAssetPayload[];
}

export interface ApkUpdaterPlugin {
  downloadAndInstall(options: { url: string }): Promise<{ started: boolean }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: ApkDownloadProgress) => void,
  ): Promise<PluginListenerHandle>;
}

export interface ReminderNotifierPlugin {
  showReminder(options: { id: number; title: string; body: string }): Promise<{ shown: boolean }>;
}

const ApkUpdater = registerPlugin<ApkUpdaterPlugin>('ApkUpdater');
const ReminderNotifier = registerPlugin<ReminderNotifierPlugin>('ReminderNotifier');

export interface CapacitorNativePlatformOptions {
  isNativeAndroidOverride?: () => boolean;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  apkUpdaterOverride?: ApkUpdaterPlugin;
}

const DEFAULT_UPDATE_TIMEOUT_MS = 4500;

export class CapacitorNativePlatformAdapter implements NativePlatformPort {
  private readonly isNativeAndroidOverride?: () => boolean;
  private readonly fetchFn?: typeof fetch;
  private readonly timeoutMs: number;
  private readonly apkUpdaterOverride?: ApkUpdaterPlugin;

  constructor(options: CapacitorNativePlatformOptions = {}) {
    this.isNativeAndroidOverride = options.isNativeAndroidOverride;
    this.fetchFn = options.fetchFn;
    this.timeoutMs = options.timeoutMs ?? DEFAULT_UPDATE_TIMEOUT_MS;
    this.apkUpdaterOverride = options.apkUpdaterOverride;
  }

  isNativeAndroid(): boolean {
    if (this.isNativeAndroidOverride) {
      return this.isNativeAndroidOverride();
    }
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  }

  async checkForApkUpdate(currentVersion: string): Promise<ApkUpdateInfo | null> {
    if (!this.isNativeAndroid()) return null;

    const fetcher = this.fetchFn ?? (typeof fetch === 'function' ? fetch : null);
    if (!fetcher) return null;

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer =
      controller && typeof setTimeout === 'function'
        ? setTimeout(() => controller.abort(), this.timeoutMs)
        : null;

    try {
      const response = await fetcher(GITHUB_RELEASES_API_URL, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: controller?.signal,
      });
      if (!response.ok) return null;

      const data = (await response.json()) as GitHubReleasePayload | null;
      if (!data || data.draft || data.prerelease || !data.tag_name) {
        return null;
      }

      const latestVersion = normalizeVersionString(data.tag_name);
      if (!latestVersion || !isNewerAppVersion(latestVersion, currentVersion)) {
        return null;
      }

      const apkAsset = data.assets?.find(
        (asset) =>
          typeof asset.name === 'string' &&
          asset.name.toLowerCase().endsWith('.apk') &&
          typeof asset.browser_download_url === 'string' &&
          /^https:\/\//i.test(asset.browser_download_url),
      );

      const downloadUrl = apkAsset?.browser_download_url ?? ANDROID_APK_LATEST_DOWNLOAD_URL;
      const releaseUrl =
        typeof data.html_url === 'string' && /^https:\/\//i.test(data.html_url)
          ? data.html_url
          : downloadUrl;

      const parsedNotes = typeof data.body === 'string' ? extractReleaseBullets(data.body, 4) : [];
      const notes =
        parsedNotes.length > 0
          ? parsedNotes
          : [`Includes the latest NotePad Studio v${latestVersion} improvements and fixes.`];

      return {
        version: latestVersion,
        downloadUrl,
        releaseUrl,
        notes,
      };
    } catch {
      return null;
    } finally {
      if (timer !== null && typeof clearTimeout === 'function') {
        clearTimeout(timer);
      }
    }
  }

  openExternalUrl(url: string): void {
    if (!/^https?:\/\//i.test(url) || typeof window === 'undefined') return;
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened && typeof document !== 'undefined') {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    }
  }

  async downloadAndInstallApk(
    url: string,
    onProgress?: (progress: ApkDownloadProgress) => void,
  ): Promise<boolean> {
    if (!this.isNativeAndroid() || !/^https:\/\//i.test(url)) {
      return false;
    }

    const plugin = this.apkUpdaterOverride ?? (Capacitor.isPluginAvailable('ApkUpdater') ? ApkUpdater : null);
    if (!plugin) {
      return false;
    }

    let listenerHandle: PluginListenerHandle | null = null;
    try {
      if (onProgress) {
        listenerHandle = await plugin.addListener('downloadProgress', (event) => {
          onProgress({
            progress: typeof event.progress === 'number' ? event.progress : null,
            status: event.status === 'installing' ? 'installing' : 'downloading',
          });
        });
      }
      const result = await plugin.downloadAndInstall({ url });
      return result?.started !== false;
    } catch {
      return false;
    } finally {
      if (listenerHandle) {
        await listenerHandle.remove().catch(() => {});
      }
    }
  }

  async shareDocument(title: string, content: string): Promise<boolean> {
    try {
      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title,
          text: content,
          dialogTitle: `Share ${title}`,
        });
        return true;
      }

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title, text: content });
        return true;
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(content);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  registerBackButton(handler: () => boolean): () => void {
    if (!Capacitor.isNativePlatform()) {
      return () => {};
    }

    let active = true;
    const listenerPromise = CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (!active) return;
      const handled = handler();
      if (!handled && !canGoBack) {
        void CapacitorApp.exitApp();
      }
    });

    return () => {
      active = false;
      void listenerPromise.then((handle) => handle.remove());
    };
  }

  async showReminderNotification(title: string, body: string, id = 1): Promise<boolean> {
    try {
      if (this.isNativeAndroid() && Capacitor.isPluginAvailable('ReminderNotifier')) {
        const res = await ReminderNotifier.showReminder({ id, title, body });
        return Boolean(res?.shown);
      }

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification(title, { body });
          return true;
        }
        if (Notification.permission === 'default') {
          const permission = await Notification.requestPermission();
          if (permission === 'granted') {
            new Notification(title, { body });
            return true;
          }
        }
      }
    } catch {
      return false;
    }
    return false;
  }
}
