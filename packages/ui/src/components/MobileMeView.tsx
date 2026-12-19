import { FolderOpen, HelpCircle, Sparkles, User } from 'lucide-react';
import type { FontFamilyId } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { ThemeSelector } from './ThemeSelector';

function getTimeGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function MobileMeView() {
  const {
    state,
    updateSettings,
    resetSettings,
    openFile,
    setModal,
  } = useNotepad();

  const noteCount = state.tabs.length;
  const folderCount = state.folders.length;
  const greeting = getTimeGreeting(new Date().getHours());

  return (
    <section className="mobile-subscreen" aria-label="Me and Preferences">
      <header className="vivo-subscreen-header me-header">
        <div className="me-header-top">
          <div className="me-header-identity">
            <span className="vivo-me-badge" aria-hidden="true">
              <User size={19} strokeWidth={2.2} />
            </span>
            <div className="me-header-copy">
              <h1 className="vivo-subscreen-title me-header-title">Welcome</h1>
              <p className="vivo-subscreen-sub me-header-sub">
                {noteCount} {noteCount === 1 ? 'note' : 'notes'} · {folderCount}{' '}
                {folderCount === 1 ? 'folder' : 'folders'}
              </p>
            </div>
          </div>

          <span className="me-status-pill" aria-label="Offline SQLite storage">
            <span className="me-status-dot" aria-hidden="true" />
            Offline SQLite
          </span>
        </div>

        <div className="me-welcome-banner" role="status" aria-live="polite">
          <div className="me-welcome-row">
            <span className="me-welcome-heading">
              <Sparkles size={14} className="me-welcome-icon" aria-hidden="true" />
              <span className="me-welcome-chip">{greeting}</span>
            </span>
            <p className="me-welcome-sub">Your workspace is ready — private &amp; offline.</p>
          </div>
          <span className="me-welcome-bar" aria-hidden="true" />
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
