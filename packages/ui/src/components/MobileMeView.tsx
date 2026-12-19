import { FolderOpen, HelpCircle } from 'lucide-react';
import type { FontFamilyId } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { ThemeSelector } from './ThemeSelector';

export function MobileMeView() {
  const {
    state,
    updateSettings,
    resetSettings,
    openFile,
    setModal,
  } = useNotepad();

  return (
    <section className="mobile-subscreen" aria-label="Me and Preferences">
      <header className="vivo-subscreen-header">
        <div>
          <h1 className="vivo-subscreen-title">Me</h1>
          <p className="vivo-subscreen-sub">
            {state.tabs.length} notes · {state.folders.length} folders · Offline SQLite
          </p>
        </div>
      </header>

      <div className="me-scroll">
        <div className="me-card">
          <div className="settings-label">Theme</div>
          <ThemeSelector />
        </div>

        <div className="me-card">
          <div className="settings-label">Editor Typography</div>
          <div className="setting-row">
            <span>Font Style</span>
            <div className="segmented-control">
              {(['sans', 'mono', 'serif'] as FontFamilyId[]).map((fam) => (
                <button
                  key={fam}
                  type="button"
                  className={`segmented-btn ${state.settings.fontFamily === fam ? 'active' : ''}`}
                  onClick={() => updateSettings({ fontFamily: fam })}
                >
                  {fam === 'sans' ? 'Sans' : fam === 'mono' ? 'Mono' : 'Serif'}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span>Font Size ({state.settings.fontSize}px)</span>
            <input
              type="range"
              min={13}
              max={24}
              value={state.settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
            />
          </div>
        </div>

        <div className="me-card">
          <div className="settings-label">Behavior</div>
          <div className="setting-row">
            <span>Word Wrap</span>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.wordWrap}
              className={`toggle-switch ${state.settings.wordWrap ? 'on' : ''}`}
              onClick={() => updateSettings({ wordWrap: !state.settings.wordWrap })}
            />
          </div>

          <div className="setting-row">
            <span>Line Numbers</span>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.showLineNumbers}
              className={`toggle-switch ${state.settings.showLineNumbers ? 'on' : ''}`}
              onClick={() => updateSettings({ showLineNumbers: !state.settings.showLineNumbers })}
            />
          </div>

          <div className="setting-row">
            <span>Spell Check</span>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.spellCheck}
              className={`toggle-switch ${state.settings.spellCheck ? 'on' : ''}`}
              onClick={() => updateSettings({ spellCheck: !state.settings.spellCheck })}
            />
          </div>
        </div>

        <div className="me-actions-row">
          <button type="button" className="btn-secondary" onClick={() => void openFile()}>
            <FolderOpen size={15} /> Import File
          </button>
          <button type="button" className="btn-secondary" onClick={() => setModal('about')}>
            <HelpCircle size={15} /> About
          </button>
          <button type="button" className="btn-secondary" onClick={resetSettings}>
            Reset
          </button>
        </div>

        <p className="me-footer-note">Thank you for using this app</p>
      </div>
    </section>
  );
}
