import { THEME_CATALOG } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';

export function ThemeSelector() {
  const { state, updateSettings } = useNotepad();

  return (
    <div className="theme-grid">
      {THEME_CATALOG.map((theme) => (
        <button
          key={theme.id}
          type="button"
          className={`theme-card ${state.settings.theme === theme.id ? 'active' : ''}`}
          onClick={() => updateSettings({ theme: theme.id })}
        >
          <span className="theme-swatch" style={{ background: theme.swatch }} />
          <span>{theme.name}</span>
        </button>
      ))}
    </div>
  );
}
