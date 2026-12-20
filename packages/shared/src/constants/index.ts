import type { ThemeId, ThemeMeta } from '../types/index';

export const APP_NAME = 'NotePad Studio';
export const APP_ID = 'com.notepadstudio.app';
export const SQLITE_DB_NAME = 'notepad_studio.db';
export const MAX_HISTORY_ENTRIES = 100;
export const GITHUB_RELEASES_API_URL =
  'https://api.github.com/repos/Sampath-kmr/Notepad_App/releases/latest';
export const ANDROID_APK_LATEST_DOWNLOAD_URL =
  'https://github.com/Sampath-kmr/Notepad_App/releases/latest/download/NotePad-Studio.apk';

export interface AppUpdateNote {
  version: string;
  title: string;
  summary: string;
  highlights: string[];
}

/**
 * Increment CURRENT_APP_VERSION sequentially on every deployment ('1.1', '1.2', ... 'n.n')
 * and prepend the matching release note entry to APP_UPDATES so the unread red dot
 * notifies users once per deployment until clicked.
 */
export const CURRENT_APP_VERSION = '2.0';

export const APP_UPDATES: AppUpdateNote[] = [
  {
    version: '2.0',
    title: 'New Update · Version 2.0',
    summary: 'Add Trash recovery, SQLite reminders, backup restore, cloud sync, and search filter polish.',
    highlights: [
      'Automated Android APK release build pipeline',
      'In-app Android APK update checker and download popup',
      'Profile (Me) screen styling and controls',
      'Notes list layout and notification updates',
    ],
  },
  {
    version: '1.9',
    title: 'New Update · Version 1.9',
    summary: 'Fix(pf) alignment footer.',
    highlights: [
      'Mobile UI visual polish, theme colors, and transitions',
      'Remove duplicate footer properties in studio.css',
    ],
  },
  {
    version: '1.8',
    title: 'New Update · Version 1.8',
    summary: 'Add in app background APK updater and Profile Update button.',
    highlights: [
      'Automated Android APK release build pipeline',
      'In-app Android APK update checker and download popup',
      'Profile (Me) screen styling and controls',
      'Mobile UI visual polish, theme colors, and transitions',
    ],
  },
  {
    version: '1.7',
    title: 'New Update · Version 1.7',
    summary: 'Replace Offline SQLite badge with conditional APK Update button.',
    highlights: [
      'In-app Android APK update checker and download popup',
      'Profile (Me) screen styling and controls',
      'Mobile UI visual polish, theme colors, and transitions',
    ],
  },
  {
    version: '1.6',
    title: 'New Update · Version 1.6',
    summary: 'Automated Android APK release build pipeline and 1 more improvement.',
    highlights: [
      'Automated Android APK release build pipeline',
      'Add versionCode bumping and fixed CI APK signing',
    ],
  },
  {
    version: '1.5',
    title: 'New Update · Version 1.5',
    summary: 'Add Android update popup, What\'s new bullets, and safe area polish.',
    highlights: [
      'Automated Android APK release build pipeline',
      'In-app Android APK update checker and download popup',
      'Profile (Me) screen styling and controls',
      'Notes list layout and notification updates',
    ],
  },
  {
    version: '1.4',
    title: 'New Update · Version 1.4',
    summary: 'Develop.',
    highlights: [
      'Make Profile footer thank-you text blue',
    ],
  },
  {
    version: '1.3',
    title: 'New Update · Version 1.3',
    summary: 'Develop.',
    highlights: [
      'Animation-add-option',
    ],
  },
  {
    version: '1.2',
    title: 'New Update · Version 1.2',
    summary: 'Open release PR when main branch protection blocks direct push.',
    highlights: [
      'Open release PR when main branch protection blocks direct push',
    ],
  },
  {
    version: '1.1',
    title: 'New Update · Version 1.1',
    summary: 'Smoother animations, quick swipe refresh, and updated mobile controls.',
    highlights: [
      'Notes entry splash and 3s Welcome back notification',
      'Swipe down on Notes, To-do, or Me to refresh',
      'Editable profile name and centered action hierarchy',
      'Note card pinning and To-do confirmation popups',
    ],
  },
];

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
