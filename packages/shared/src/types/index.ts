export type ThemeId = 'mica-light' | 'obsidian-dark' | 'sepia-paper' | 'midnight-nord';

export type FontFamilyId = 'mono' | 'sans' | 'serif';

export type LineEnding = 'LF' | 'CRLF';

export type MobileScreenRoute = 'notes' | 'todo' | 'me';

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  mode: 'light' | 'dark';
  statusBarColor: string;
  swatch: string;
}
