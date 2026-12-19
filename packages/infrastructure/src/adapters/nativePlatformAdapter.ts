import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import type { NativePlatformPort } from '@notepad/application';

export class CapacitorNativePlatformAdapter implements NativePlatformPort {
  isNativeAndroid(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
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
}
