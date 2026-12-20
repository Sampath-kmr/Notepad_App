import React, { useEffect, useState } from 'react';
import { Check, CircleCheck, FolderPlus, HelpCircle, X } from 'lucide-react';
import type { FolderColor } from '@notepad/core';
import type { FontFamilyId } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { FolderBadgeIcon } from './MobileFoldersDrawer';
import { ThemeSelector } from './ThemeSelector';

const SHORTCUTS: Array<[string, string]> = [
  ['New Tab', 'Ctrl + N'],
  ['Open File', 'Ctrl + O'],
  ['Save / Save As', 'Ctrl + S / Ctrl + Shift + S'],
  ['Close Tab', 'Ctrl + W'],
  ['Find / Replace', 'Ctrl + F / Ctrl + H'],
  ['Go To Line', 'Ctrl + G'],
  ['Zoom In / Out / Reset', 'Ctrl + = / - / 0'],
  ['Toggle Word Wrap', 'Alt + Z'],
  ['Insert Time & Date', 'F5'],
  ['Zen Focus Mode', 'F11'],
];

const QUICK_REMINDERS = ['In 15 min', 'In 1 hour', 'Today, 6:00 PM', 'Tomorrow, 9:30 AM', 'Every day'];

function formatDueTimestamp(ms: number): string {
  return new Date(ms).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function Modals() {
  const {
    state,
    activeTab,
    setModal,
    updateSettings,
    resetSettings,
    goToLine,
    createFolder,
    moveTabToFolder,
    addTodo,
  } = useNotepad();

  const [lineInput, setLineInput] = useState('1');
  const [folderName, setFolderName] = useState('');
  const [folderColor, setFolderColor] = useState<FolderColor>('yellow');
  const [parentId, setParentId] = useState<string>('');

  const [todoText, setTodoText] = useState('');
  const [todoDue, setTodoDue] = useState('');
  const [todoDueAt, setTodoDueAt] = useState<number | null>(null);
  const [todoDueInput, setTodoDueInput] = useState('');
  const [todoColor, setTodoColor] = useState<FolderColor>('blue');

  useEffect(() => {
    if (state.activeModal === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModal('none');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.activeModal, setModal]);

  if (state.activeModal === 'none') return null;

  const close = () => setModal('none');

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {state.activeModal === 'settings' && (
        <div className="modal-card" role="dialog" aria-modal="true" aria-label="Preferences">
          <div className="modal-header">
            <h2 className="modal-title">Preferences</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <div className="settings-label">Appearance Theme</div>
          <ThemeSelector />

          <div className="settings-label">Typography</div>
          <div className="setting-row">
            <span>Font Family</span>
            <div className="segmented-control">
              {(['mono', 'sans', 'serif'] as FontFamilyId[]).map((fam) => (
                <button
                  key={fam}
                  type="button"
                  className={`segmented-btn ${state.settings.fontFamily === fam ? 'active' : ''}`}
                  onClick={() => updateSettings({ fontFamily: fam })}
                >
                  {fam === 'mono' ? 'Mono' : fam === 'sans' ? 'Sans' : 'Serif'}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span>Font Size ({state.settings.fontSize}px)</span>
            <input
              type="range"
              min={12}
              max={24}
              value={state.settings.fontSize}
              onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <span>Tab Width</span>
            <div className="segmented-control">
              {([2, 4] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`segmented-btn ${state.settings.tabSize === sz ? 'active' : ''}`}
                  onClick={() => updateSettings({ tabSize: sz })}
                >
                  {sz} spaces
                </button>
              ))}
            </div>
          </div>

          <div className="settings-label">Editor Behavior</div>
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
            <span>Status Bar</span>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.showStatusBar}
              className={`toggle-switch ${state.settings.showStatusBar ? 'on' : ''}`}
              onClick={() => updateSettings({ showStatusBar: !state.settings.showStatusBar })}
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

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={resetSettings}>
              Reset Defaults
            </button>
            <button type="button" className="btn-primary" onClick={close}>
              Done
            </button>
          </div>
        </div>
      )}

      {state.activeModal === 'goto' && (
        <form
          className="modal-card compact popup-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Go To Line"
          onSubmit={(e) => {
            e.preventDefault();
            const parsed = Number.parseInt(lineInput, 10);
            if (!Number.isNaN(parsed) && parsed >= 1) goToLine(parsed);
          }}
        >
          <div className="modal-header">
            <h2 className="modal-title">Go To Line</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <input
            className="goto-input"
            type="number"
            min={1}
            autoFocus
            value={lineInput}
            onChange={(e) => setLineInput(e.target.value)}
            placeholder="Line number..."
          />
          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Go
            </button>
          </div>
        </form>
      )}

      {state.activeModal === 'new-folder' && (
        <form
          className="modal-card compact popup-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="New Folder"
          onSubmit={(e) => {
            e.preventDefault();
            if (folderName.trim()) {
              createFolder(folderName.trim(), folderColor, parentId || null);
              setFolderName('');
              setParentId('');
              close();
            }
          }}
        >
          <div className="modal-header">
            <h2 className="modal-title">Create New Folder</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <input
            className="goto-input"
            type="text"
            autoFocus
            value={folderName}
            onChange={(e) => setFolderName(e.target.value)}
            placeholder="Enter folder name..."
          />

          <div className="settings-label">Folder Color</div>
          <div className="folder-color-row">
            {(['yellow', 'blue', 'pink', 'green', 'purple'] as FolderColor[]).map((c) => (
              <button
                key={c}
                type="button"
                className={`folder-color-btn ${folderColor === c ? 'active' : ''}`}
                onClick={() => setFolderColor(c)}
                aria-label={`Color ${c}`}
              >
                <FolderBadgeIcon color={c} size={20} />
              </button>
            ))}
          </div>

          <div className="settings-label">Place Inside</div>
          <div className="parent-chip-grid" role="radiogroup" aria-label="Parent folder">
            <button
              type="button"
              className={`parent-pill-btn ${parentId === '' ? 'active' : ''}`}
              onClick={() => setParentId('')}
            >
              Top level
            </button>
            {state.folders
              .filter((f) => !f.parentId)
              .map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`parent-pill-btn ${parentId === f.id ? 'active' : ''}`}
                  onClick={() => setParentId(f.id)}
                >
                  <FolderBadgeIcon color={f.color} size={13} />
                  <span>{f.name}</span>
                </button>
              ))}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Folder
            </button>
          </div>
        </form>
      )}

      {state.activeModal === 'folder-picker' && (
        <div
          className="modal-card compact popup-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Move to Folder"
        >
          <div className="modal-header">
            <h2 className="modal-title">Move Note to Folder</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <div className="folder-picker-list">
            <button
              type="button"
              className={`folder-picker-row ${activeTab.folderId === null ? 'active' : ''}`}
              onClick={() => {
                moveTabToFolder(activeTab.id, null);
                close();
              }}
            >
              <span className="folder-picker-left">
                <HelpCircle size={18} color="#2f80ed" />
                <span>Uncategorized</span>
              </span>
              {activeTab.folderId === null && <Check size={16} color="var(--accent)" />}
            </button>

            {state.folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                className={`folder-picker-row ${activeTab.folderId === folder.id ? 'active' : ''}`}
                onClick={() => {
                  moveTabToFolder(activeTab.id, folder.id);
                  close();
                }}
              >
                <span className="folder-picker-left">
                  <FolderBadgeIcon color={folder.color} size={18} />
                  <span>{folder.name}</span>
                </span>
                {activeTab.folderId === folder.id && <Check size={16} color="var(--accent)" />}
              </button>
            ))}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setModal('new-folder')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <FolderPlus size={15} /> New Folder
            </button>
            <button type="button" className="btn-primary" onClick={close}>
              Done
            </button>
          </div>
        </div>
      )}

      {state.activeModal === 'new-todo' && (
        <form
          className="modal-card compact popup-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="New To-do"
          onSubmit={(e) => {
            e.preventDefault();
            if (todoText.trim()) {
              addTodo(todoText.trim(), todoDue.trim() || undefined, todoColor, todoDueAt);
              setTodoText('');
              setTodoDue('');
              setTodoDueAt(null);
              setTodoDueInput('');
              close();
            }
          }}
        >
          <div className="modal-header">
            <h2 className="modal-title todo-modal-title">
              <span className="todo-modal-badge" aria-hidden="true">
                <CircleCheck size={16} />
              </span>
              New To-do
            </h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>

          <input
            className="goto-input"
            type="text"
            autoFocus
            value={todoText}
            onChange={(e) => setTodoText(e.target.value)}
            placeholder="What needs to be done?"
          />

          <input
            className="goto-input"
            type="text"
            value={todoDue}
            onChange={(e) => {
              setTodoDue(e.target.value);
              if (!e.target.value.trim()) setTodoDueAt(null);
            }}
            placeholder="Reminder label (optional)..."
          />

          <label className="todo-datetime-label">
            <span>Schedule Reminder</span>
            <input
              type="datetime-local"
              className="todo-datetime-input"
              aria-label="Reminder date and time"
              value={todoDueInput}
              onChange={(e) => {
                const val = e.target.value;
                setTodoDueInput(val);
                if (!val) {
                  setTodoDueAt(null);
                  return;
                }
                const parsed = new Date(val).getTime();
                if (!Number.isNaN(parsed)) {
                  setTodoDueAt(parsed);
                  setTodoDue(formatDueTimestamp(parsed));
                }
              }}
            />
          </label>

          <div className="parent-chip-grid">
            {QUICK_REMINDERS.map((r) => (
              <button
                key={r}
                type="button"
                className={`parent-pill-btn ${todoDue === r || (r === 'In 15 min' && todoDueAt !== null && todoDue.startsWith('In 15 min')) ? 'active' : ''}`}
                onClick={() => {
                  if (r === 'In 15 min') {
                    const targetMs = Date.now() + 15 * 60_000;
                    setTodoDueAt(targetMs);
                    setTodoDue(`In 15 min · ${formatDueTimestamp(targetMs)}`);
                    setTodoDueInput('');
                  } else if (r === 'In 1 hour') {
                    const targetMs = Date.now() + 60 * 60_000;
                    setTodoDueAt(targetMs);
                    setTodoDue(`In 1 hour · ${formatDueTimestamp(targetMs)}`);
                    setTodoDueInput('');
                  } else {
                    setTodoDueAt(null);
                    setTodoDueInput('');
                    setTodoDue(todoDue === r ? '' : r);
                  }
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="settings-label">Card Color</div>
          <div className="folder-color-row">
            {(['blue', 'green', 'yellow', 'pink'] as FolderColor[]).map((c) => (
              <button
                key={c}
                type="button"
                className={`folder-color-btn ${todoColor === c ? 'active' : ''}`}
                onClick={() => setTodoColor(c)}
                aria-label={`Todo color ${c}`}
              >
                <span className="card-color-dot" style={{ background: c === 'blue' ? '#b8e1ff' : c === 'green' ? '#bcebd0' : c === 'yellow' ? '#fdf4bf' : '#fbd6d6' }} />
              </button>
            ))}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-secondary" onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={!todoText.trim()}
            >
              Add To-do
            </button>
          </div>
        </form>
      )}

      {state.activeModal === 'shortcuts' && (
        <div className="modal-card popup-dialog" role="dialog" aria-modal="true" aria-label="Keyboard Shortcuts">
          <div className="modal-header">
            <h2 className="modal-title">Keyboard Shortcuts</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="shortcut-list">
            {SHORTCUTS.map(([label, keys]) => (
              <React.Fragment key={label}>
                <span>{label}</span>
                <span className="kbd-badge">{keys}</span>
              </React.Fragment>
            ))}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn-primary" onClick={close}>
              Close
            </button>
          </div>
        </div>
      )}

      {state.activeModal === 'about' && (
        <div className="modal-card compact popup-dialog" role="dialog" aria-modal="true" aria-label="About NotePad Studio">
          <div className="modal-header">
            <h2 className="modal-title">NotePad Studio</h2>
            <button type="button" className="icon-btn" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            Offline-first Android &amp; Web Notepad built with React 19, TypeScript, Capacitor,
            and SQLite in a modular pnpm monorepo architecture.
          </p>
          <div className="modal-footer">
            <button type="button" className="btn-primary" onClick={close}>
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
