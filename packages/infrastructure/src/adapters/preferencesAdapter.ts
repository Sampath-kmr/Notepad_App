import { Preferences } from '@capacitor/preferences';
import type { PreferencesRepository } from '@notepad/application';
import { DEFAULT_SETTINGS, type EditorSettings } from '@notepad/core';

const SETTINGS_KEY = 'notepad_studio_settings_v1';
const ACTIVE_TAB_KEY = 'notepad_studio_active_tab_v1';

export class CapacitorPreferencesAdapter implements PreferencesRepository {
  async loadSettings(): Promise<EditorSettings | null> {
    try {
      const { value } = await Preferences.get({ key: SETTINGS_KEY });
      if (!value) return null;
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(value) as Partial<EditorSettings>) };
    } catch {
      return null;
    }
  }

  async saveSettings(settings: EditorSettings): Promise<void> {
    try {
      await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(settings) });
    } catch {
      // ignore preference write failure
    }
  }

  async loadActiveTabId(): Promise<string | null> {
    try {
      const { value } = await Preferences.get({ key: ACTIVE_TAB_KEY });
      return value ?? null;
    } catch {
      return null;
    }
  }

  async saveActiveTabId(tabId: string): Promise<void> {
    try {
      await Preferences.set({ key: ACTIVE_TAB_KEY, value: tabId });
    } catch {
      // ignore
    }
  }
}
