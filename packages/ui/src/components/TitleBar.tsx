import { Columns2, Maximize2, Minimize2, Palette, PanelLeft, Share2 } from 'lucide-react';
import { THEME_CATALOG, type ThemeId } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { DocumentTabs } from './DocumentTabs';

export function TitleBar() {
  const {
    state,
    updateSettings,
    toggleZenMode,
    shareActiveDocument,
    showToast,
  } = useNotepad();

  const cycleTheme = () => {
    const ids = THEME_CATALOG.map((t) => t.id);
    const nextTheme: ThemeId = ids[(ids.indexOf(state.settings.theme) + 1) % ids.length];
    const meta = THEME_CATALOG.find((t) => t.id === nextTheme)!;
    updateSettings({ theme: nextTheme });
    showToast(`Theme: ${meta.name}`);
  };

  return (
    <header className="titlebar" aria-label="Window title bar">
      <div className="brand-badge desktop-brand" title="NotePad Studio">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="3" y="2" width="18" height="20" rx="4" fill="var(--accent)" />
          <path
            d="M7 8h10M7 12h10M7 16h6"
            stroke="var(--text-on-accent)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <span>NotePad</span>
      </div>

      <DocumentTabs />

      <div className="titlebar-controls">
        <button
          type="button"
          className={`icon-btn ${state.settings.showSidebar ? 'active' : ''}`}
          onClick={() => updateSettings({ showSidebar: !state.settings.showSidebar })}
          title="Documents Sidebar"
          aria-label="Toggle Documents Sidebar"
        >
          <PanelLeft size={15} />
        </button>

        <button
          type="button"
          className={`icon-btn ${state.settings.showPreview ? 'active' : ''}`}
          onClick={() => updateSettings({ showPreview: !state.settings.showPreview })}
          title="Toggle Markdown Preview"
          aria-label="Toggle Markdown Preview"
        >
          <Columns2 size={15} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={() => void shareActiveDocument()}
          title="Share Document"
          aria-label="Share Document"
        >
          <Share2 size={15} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={cycleTheme}
          title="Switch Theme"
          aria-label="Switch Theme"
        >
          <Palette size={15} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={toggleZenMode}
          title="Zen Mode (F11)"
          aria-label="Toggle Zen Mode"
        >
          {state.isZenMode ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>
    </header>
  );
}
