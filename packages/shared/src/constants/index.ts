import type { ThemeId, ThemeMeta } from '../types/index';

export const APP_NAME = 'NotePad Studio';
export const APP_ID = 'com.notepadstudio.app';
export const SQLITE_DB_NAME = 'notepad_studio.db';
export const MAX_HISTORY_ENTRIES = 100;

export const THEME_CATALOG: ThemeMeta[] = [
  {
    id: 'mica-light',
    name: 'Mica Light',
    mode: 'light',
    statusBarColor: '#e5e9f0',
    swatch: 'linear-gradient(135deg, #ffffff 50%, #2563eb 50%)',
  },
  {
    id: 'obsidian-dark',
    name: 'Obsidian Dark',
    mode: 'dark',
    statusBarColor: '#11151d',
    swatch: 'linear-gradient(135deg, #191e28 50%, #60a5fa 50%)',
  },
  {
    id: 'sepia-paper',
    name: 'Sepia Paper',
    mode: 'light',
    statusBarColor: '#e3d6bc',
    swatch: 'linear-gradient(135deg, #fbf6eb 50%, #b45309 50%)',
  },
  {
    id: 'midnight-nord',
    name: 'Midnight Nord',
    mode: 'dark',
    statusBarColor: '#1f2735',
    swatch: 'linear-gradient(135deg, #283244 50%, #88c0d0 50%)',
  },
];

export function getThemeMeta(id: ThemeId): ThemeMeta {
  return THEME_CATALOG.find((t) => t.id === id) ?? THEME_CATALOG[0];
}
