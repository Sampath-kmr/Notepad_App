import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  Cloud,
  Download,
  FolderOpen,
  HardDriveDownload,
  HelpCircle,
  Loader2,
  Palette,
  Pencil,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Type,
  Upload,
  User,
  X,
} from 'lucide-react';
import { CURRENT_APP_VERSION, type FontFamilyId } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { PullToRefresh } from './PullToRefresh';
import { ThemeSelector } from './ThemeSelector';

const PROFILE_NAME_KEY = 'notepad_profile_name';
const DEFAULT_PROFILE_NAME = 'Comeon';

function readStoredProfileName(): string {
  try {
    const saved = window.localStorage.getItem(PROFILE_NAME_KEY)?.trim();
    return saved || DEFAULT_PROFILE_NAME;
  } catch {
    return DEFAULT_PROFILE_NAME;
  }
}

const PREVIEW_FONT_MAP: Record<FontFamilyId, string> = {
  sans: 'var(--font-ui)',
  mono: 'var(--font-mono)',
  serif: 'var(--font-serif)',
};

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
    showToast,
    registerOverlayBackHandler,
    refreshWorkspace,
    availableApkUpdate,
    apkDownloadState,
    openApkUpdatePopup,
    exportBackup,
    importBackup,
    cloudSync,
    syncBusy,
    updateCloudSync,
    syncNow,
    testSyncConnection,
  } = useNotepad();

  const [profileName, setProfileName] = useState<string>(readStoredProfileName);
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLFormElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (editOpen) {
      wasOpenRef.current = true;
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      editButtonRef.current?.focus();
    }
  }, [editOpen]);

  useEffect(() => {
    if (!editOpen) return;
    const unregisterBack = registerOverlayBackHandler(() => {
      setEditOpen(false);
      return true;
    });
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setEditOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      unregisterBack();
      document.removeEventListener('keydown', handleKey);
    };
  }, [editOpen, registerOverlayBackHandler]);

  const openRenameSheet = () => {
    setDraftName(profileName);
    setEditOpen(true);
  };

  const handleSaveName = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    try {
      window.localStorage.setItem(PROFILE_NAME_KEY, trimmed);
    } catch {
      showToast('Could not save profile name');
      return;
    }
    setProfileName(trimmed);
    setEditOpen(false);
    showToast(`Renamed to ${trimmed}`);
  };

  const handleSheetKeyDown = (event: ReactKeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Tab' || !sheetRef.current) return;
    const focusables = Array.from(
      sheetRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (event.shiftKey) {
      if (active === first || !sheetRef.current.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !sheetRef.current.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  const noteCount = state.tabs.filter((t) => !t.deletedAt).length;
  const folderCount = state.folders.length;
  const openTodoCount = state.todos.filter((todo) => !todo.completed).length;
  const greeting = getTimeGreeting(new Date().getHours());
  const lastSyncLabel = cloudSync.lastSyncedAt
    ? new Date(cloudSync.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Never synced';

  return (
    <PullToRefresh
      className="mobile-subscreen me-subscreen"
      ariaLabel="Me and Preferences"
      scrollSelector=".me-scroll"
      disabled={editOpen}
      refreshLabel="Refreshing profile..."
      onRefresh={async () => {
        await refreshWorkspace();
        setProfileName(readStoredProfileName());
        showToast('Workspace refreshed');
      }}
    >
      <header className="vivo-subscreen-header me-header" inert={editOpen || undefined}>
        <div className="me-header-top">
          <div className="me-header-identity">
            <span className="vivo-me-badge" aria-hidden="true">
              <User size={20} strokeWidth={2.2} />
            </span>
            <div className="me-header-copy">
              <div className="me-name-row">
                <h1 className="vivo-subscreen-title me-header-title">{profileName}</h1>
                <button
                  ref={editButtonRef}
                  type="button"
                  className="me-name-edit-btn"
                  onClick={openRenameSheet}
                  aria-label="Edit profile name"
                  aria-expanded={editOpen}
                  title="Edit name"
                >
                  <Pencil size={12} strokeWidth={2.2} />
                </button>
              </div>
              <p className="vivo-subscreen-sub me-header-sub">Private Notepad Workspace</p>
            </div>
          </div>

          {availableApkUpdate && (
            <button
              type="button"
              className="me-update-btn"
              onClick={openApkUpdatePopup}
              aria-label={`Update to version ${availableApkUpdate.version}`}
              title={`Update to v${availableApkUpdate.version}`}
            >
              {apkDownloadState.status !== 'idle' ? (
                <>
                  <Loader2 size={12.5} strokeWidth={2.4} className="apk-update-spin" aria-hidden="true" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <Download size={12.5} strokeWidth={2.4} aria-hidden="true" />
                  <span>Update</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="me-welcome-banner" role="status" aria-live="polite">
          <div className="me-welcome-row">
            <span className="me-welcome-heading">
              <Sparkles size={14} className="me-welcome-icon" aria-hidden="true" />
              <span className="me-welcome-chip">{greeting}</span>
            </span>
            <p className="me-welcome-sub">Your workspace is ready — private &amp; offline.</p>
          </div>

          <div className="me-stats-strip" aria-label="Workspace summary">
            <div className="me-stat-item">
              <span className="me-stat-value">{noteCount}</span>
              <span className="me-stat-label">{noteCount === 1 ? 'Note' : 'Notes'}</span>
            </div>
            <span className="me-stat-divider" aria-hidden="true" />
            <div className="me-stat-item">
              <span className="me-stat-value">{folderCount}</span>
              <span className="me-stat-label">{folderCount === 1 ? 'Folder' : 'Folders'}</span>
            </div>
            <span className="me-stat-divider" aria-hidden="true" />
            <div className="me-stat-item">
              <span className="me-stat-value">{openTodoCount}</span>
              <span className="me-stat-label">{openTodoCount === 1 ? 'To-do' : 'To-dos'}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="me-scroll" inert={editOpen || undefined}>
        <div className="me-card me-stagger-1">
          <div className="me-card-head">
            <span className="me-card-icon" aria-hidden="true">
              <Palette size={14} />
            </span>
            <div className="settings-label">Theme</div>
          </div>
          <ThemeSelector />
        </div>

        <div className="me-card me-stagger-2">
          <div className="me-card-head">
            <span className="me-card-icon" aria-hidden="true">
              <Type size={14} />
            </span>
            <div className="settings-label">Editor Typography</div>
          </div>

          <div className="setting-row">
            <span className="me-setting-title">Font Style</span>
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

          <div className="me-row-divider" aria-hidden="true" />

          <div className="setting-row">
            <span className="me-setting-title">
              Font Size <span className="me-size-badge">({state.settings.fontSize}px)</span>
            </span>
            <input
              type="range"
              className="me-range-slider"
              aria-label="Editor font size"
              min={13}
              max={24}
              value={state.settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
            />
          </div>

          <div
            className="me-type-preview"
            style={{
              fontFamily: PREVIEW_FONT_MAP[state.settings.fontFamily],
              fontSize: `${Math.min(18, state.settings.fontSize)}px`,
            }}
          >
            Quick brown fox — crisp offline notes.
          </div>
        </div>

        <div className="me-card me-stagger-3">
          <div className="me-card-head">
            <span className="me-card-icon" aria-hidden="true">
              <SlidersHorizontal size={14} />
            </span>
            <div className="settings-label">Behavior</div>
          </div>

          <div className="setting-row">
            <div className="me-setting-copy">
              <span className="me-setting-title">Word Wrap</span>
              <span className="me-setting-desc">Fit long lines inside mobile screen</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.wordWrap}
              aria-label="Word Wrap"
              className={`toggle-switch ${state.settings.wordWrap ? 'on' : ''}`}
              onClick={() => updateSettings({ wordWrap: !state.settings.wordWrap })}
            />
          </div>

          <div className="me-row-divider" aria-hidden="true" />

          <div className="setting-row">
            <div className="me-setting-copy">
              <span className="me-setting-title">Line Numbers</span>
              <span className="me-setting-desc">Display numbered editor gutter</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.showLineNumbers}
              aria-label="Line Numbers"
              className={`toggle-switch ${state.settings.showLineNumbers ? 'on' : ''}`}
              onClick={() => updateSettings({ showLineNumbers: !state.settings.showLineNumbers })}
            />
          </div>

          <div className="me-row-divider" aria-hidden="true" />

          <div className="setting-row">
            <div className="me-setting-copy">
              <span className="me-setting-title">Spell Check</span>
              <span className="me-setting-desc">Highlight spelling suggestions</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.spellCheck}
              aria-label="Spell Check"
              className={`toggle-switch ${state.settings.spellCheck ? 'on' : ''}`}
              onClick={() => updateSettings({ spellCheck: !state.settings.spellCheck })}
            />
          </div>
        </div>

        <div className="me-card me-stagger-4">
          <div className="me-card-head">
            <span className="me-card-icon" aria-hidden="true">
              <HardDriveDownload size={14} />
            </span>
            <div className="settings-label">Backup &amp; Cloud Sync</div>
          </div>

          <div className="me-backup-row">
            <button
              type="button"
              className="me-action-btn"
              onClick={() => void exportBackup()}
            >
              <Download size={14} /> Export Backup
            </button>
            <button
              type="button"
              className="me-action-btn"
              onClick={() => void importBackup()}
            >
              <Upload size={14} /> Restore Backup
            </button>
          </div>

          <div className="me-row-divider" aria-hidden="true" />

          <div className="setting-row">
            <div className="me-setting-copy">
              <span className="me-setting-title">
                <Cloud size={13} style={{ marginRight: 5, verticalAlign: '-2px' }} aria-hidden="true" />
                Auto Cloud Sync
              </span>
              <span className="me-setting-desc">Sync notes &amp; to-dos · Last: {lastSyncLabel}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={cloudSync.enabled}
              aria-label="Auto Cloud Sync"
              className={`toggle-switch ${cloudSync.enabled ? 'on' : ''}`}
              onClick={() => updateCloudSync({ enabled: !cloudSync.enabled })}
            />
          </div>

          <div className="me-sync-fields">
            <input
              type="url"
              className="me-sync-input"
              aria-label="Sync server URL"
              placeholder="Sync server URL (e.g. http://localhost:4100)"
              value={cloudSync.serverUrl}
              onChange={(e) => updateCloudSync({ serverUrl: e.target.value })}
            />
            <input
              type="text"
              className="me-sync-input"
              aria-label="Workspace sync key"
              placeholder="Workspace sync key (same on phone & web)"
              value={cloudSync.syncKey}
              onChange={(e) => updateCloudSync({ syncKey: e.target.value })}
            />
            <div className="me-sync-actions">
              <button
                type="button"
                className="btn-secondary me-sync-btn"
                onClick={() => void testSyncConnection()}
              >
                Test Connection
              </button>
              <button
                type="button"
                className="btn-primary me-sync-btn"
                disabled={syncBusy}
                onClick={() => void syncNow(false)}
              >
                {syncBusy ? (
                  <>
                    <Loader2 size={13} className="apk-update-spin" aria-hidden="true" /> Syncing...
                  </>
                ) : (
                  <>
                    <RefreshCw size={13} aria-hidden="true" /> Sync Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="me-actions-stack me-stagger-4">
          <button
            type="button"
            className="me-action-primary"
            onClick={() => void openFile()}
          >
            <span className="me-action-primary-icon" aria-hidden="true">
              <FolderOpen size={16} />
            </span>
            <span className="me-action-primary-copy">
              <span className="me-action-primary-title">Import File</span>
              <span className="me-action-primary-sub">Open .txt or .md notes</span>
            </span>
          </button>

          <div className="me-actions-pair">
            <button
              type="button"
              className="me-action-btn me-action-info"
              onClick={() => setModal('about')}
            >
              <HelpCircle size={15} /> About
            </button>
            <button
              type="button"
              className="me-action-btn me-action-reset"
              onClick={resetSettings}
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>
        </div>

        <div className="me-footer">
          <p className="me-footer-note">Thank you for using this app</p>
          <p className="me-footer-version">Version {CURRENT_APP_VERSION}</p>
        </div>
      </div>

      {editOpen && (
        <div
          className="me-rename-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
        >
          <form
            ref={sheetRef}
            className="me-rename-sheet"
            onSubmit={handleSaveName}
            onKeyDown={handleSheetKeyDown}
            role="dialog"
            aria-modal="true"
            aria-label="Rename profile"
          >
            <span className="me-sheet-handle" aria-hidden="true" />
            <div className="me-rename-head">
              <label className="me-rename-label" htmlFor="me-profile-name-input">
                Edit Profile Name
              </label>
              <button
                type="button"
                className="me-sheet-close"
                onClick={() => setEditOpen(false)}
                aria-label="Close rename popup"
              >
                <X size={16} />
              </button>
            </div>
            <input
              id="me-profile-name-input"
              type="text"
              className="me-rename-input"
              aria-label="Profile name"
              placeholder="Enter your name"
              maxLength={32}
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
            />
            <div className="me-rename-actions">
              <button
                type="button"
                className="me-rename-cancel"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="me-rename-save"
                disabled={!draftName.trim()}
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </PullToRefresh>
  );
}
