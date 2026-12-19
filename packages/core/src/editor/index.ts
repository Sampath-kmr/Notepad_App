import type { FontFamilyId, ThemeId } from '@notepad/shared';

export interface EditorSettings {
  theme: ThemeId;
  fontFamily: FontFamilyId;
  fontSize: number;
  tabSize: 2 | 4;
  wordWrap: boolean;
  showLineNumbers: boolean;
  showStatusBar: boolean;
  showSidebar: boolean;
  showPreview: boolean;
  spellCheck: boolean;
  zoomPercent: number;
}

export interface FindReplaceState {
  isOpen: boolean;
  showReplace: boolean;
  query: string;
  replaceWith: string;
  matchCase: boolean;
  wholeWord: boolean;
  activeMatchIndex: number;
}

export const DEFAULT_SETTINGS: EditorSettings = {
  theme: 'mica-light',
  fontFamily: 'sans',
  fontSize: 16,
  tabSize: 2,
  wordWrap: true,
  showLineNumbers: true,
  showStatusBar: true,
  showSidebar: false,
  showPreview: false,
  spellCheck: false,
  zoomPercent: 100,
};

export const DEFAULT_FIND_STATE: FindReplaceState = {
  isOpen: false,
  showReplace: false,
  query: '',
  replaceWith: '',
  matchCase: false,
  wholeWord: false,
  activeMatchIndex: 0,
};
