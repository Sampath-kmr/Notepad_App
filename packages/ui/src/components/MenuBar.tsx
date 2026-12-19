import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  FilePlus,
  FolderOpen,
  HelpCircle,
  Printer,
  Redo2,
  Replace,
  Save,
  Search,
  Settings,
  Undo2,
} from 'lucide-react';
import { useNotepad } from '../NotepadProvider';

type MenuKey = 'file' | 'edit' | 'view' | 'help' | null;

export function MenuBar() {
  const {
    state,
    activeTab,
    newTab,
    openFile,
    saveFile,
    closeTab,
    undo,
    redo,
    insertTimestamp,
    openFind,
    setModal,
    updateSettings,
    zoomIn,
    zoomOut,
    zoomReset,
    toggleZenMode,
    focusEditor,
  } = useNotepad();

  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const runAndClose = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  const selectAllText = () => {
    const el = document.querySelector<HTMLTextAreaElement>('.editor-textarea');
    if (el) {
      el.focus();
      el.setSelectionRange(0, el.value.length);
    }
  };

  return (
    <nav className="menubar" ref={barRef} aria-label="Application menu">
      <div className="menu-group">
        <div className="menu-trigger-wrap">
          <button
            type="button"
            className={`menu-trigger ${openMenu === 'file' ? 'open' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}
            onMouseEnter={() => openMenu && setOpenMenu('file')}
          >
            File
          </button>
          {openMenu === 'file' && (
            <div className="menu-dropdown" role="menu">
              <button type="button" className="menu-item" onClick={() => runAndClose(() => newTab())}>
                <span className="menu-item-left"><FilePlus size={14} /> New Tab</span>
                <span className="menu-shortcut">Ctrl+N</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => void openFile())}>
                <span className="menu-item-left"><FolderOpen size={14} /> Open...</span>
                <span className="menu-shortcut">Ctrl+O</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => void saveFile(true, false))}>
                <span className="menu-item-left"><Save size={14} /> Save</span>
                <span className="menu-shortcut">Ctrl+S</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => void saveFile(true, true))}>
                <span className="menu-item-left"><Save size={14} /> Save As...</span>
                <span className="menu-shortcut">Ctrl+Shift+S</span>
              </button>
              <div className="menu-divider" />
              <button type="button" className="menu-item" onClick={() => runAndClose(() => window.print())}>
                <span className="menu-item-left"><Printer size={14} /> Print</span>
                <span className="menu-shortcut">Ctrl+P</span>
              </button>
              <div className="menu-divider" />
              <button type="button" className="menu-item" onClick={() => runAndClose(() => closeTab(activeTab.id))}>
                <span className="menu-item-left">Close Tab</span>
                <span className="menu-shortcut">Ctrl+W</span>
              </button>
            </div>
          )}
        </div>

        <div className="menu-trigger-wrap">
          <button
            type="button"
            className={`menu-trigger ${openMenu === 'edit' ? 'open' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}
            onMouseEnter={() => openMenu && setOpenMenu('edit')}
          >
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="menu-dropdown" role="menu">
              <button
                type="button"
                className="menu-item"
                disabled={activeTab.undoStack.length === 0}
                onClick={() => runAndClose(() => { undo(); focusEditor(); })}
              >
                <span className="menu-item-left"><Undo2 size={14} /> Undo</span>
                <span className="menu-shortcut">Ctrl+Z</span>
              </button>
              <button
                type="button"
                className="menu-item"
                disabled={activeTab.redoStack.length === 0}
                onClick={() => runAndClose(() => { redo(); focusEditor(); })}
              >
                <span className="menu-item-left"><Redo2 size={14} /> Redo</span>
                <span className="menu-shortcut">Ctrl+Y</span>
              </button>
              <div className="menu-divider" />
              <button type="button" className="menu-item" onClick={() => runAndClose(() => openFind(false))}>
                <span className="menu-item-left"><Search size={14} /> Find</span>
                <span className="menu-shortcut">Ctrl+F</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => openFind(true))}>
                <span className="menu-item-left"><Replace size={14} /> Replace</span>
                <span className="menu-shortcut">Ctrl+H</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => setModal('goto'))}>
                <span className="menu-item-left">Go To Line...</span>
                <span className="menu-shortcut">Ctrl+G</span>
              </button>
              <div className="menu-divider" />
              <button type="button" className="menu-item" onClick={() => runAndClose(selectAllText)}>
                <span className="menu-item-left">Select All</span>
                <span className="menu-shortcut">Ctrl+A</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(insertTimestamp)}>
                <span className="menu-item-left"><Clock size={14} /> Time/Date</span>
                <span className="menu-shortcut">F5</span>
              </button>
            </div>
          )}
        </div>

        <div className="menu-trigger-wrap">
          <button
            type="button"
            className={`menu-trigger ${openMenu === 'view' ? 'open' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}
            onMouseEnter={() => openMenu && setOpenMenu('view')}
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className="menu-dropdown" role="menu">
              <button type="button" className="menu-item" onClick={() => runAndClose(zoomIn)}>
                <span className="menu-item-left">Zoom In</span>
                <span className="menu-shortcut">Ctrl+=</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(zoomOut)}>
                <span className="menu-item-left">Zoom Out</span>
                <span className="menu-shortcut">Ctrl+-</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(zoomReset)}>
                <span className="menu-item-left">Restore Default Zoom</span>
                <span className="menu-shortcut">Ctrl+0</span>
              </button>
              <div className="menu-divider" />
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(() => updateSettings({ wordWrap: !state.settings.wordWrap }))}
              >
                <span className="menu-item-left">
                  <Check size={14} style={{ opacity: state.settings.wordWrap ? 1 : 0 }} /> Word Wrap
                </span>
                <span className="menu-shortcut">Alt+Z</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(() => updateSettings({ showLineNumbers: !state.settings.showLineNumbers }))}
              >
                <span className="menu-item-left">
                  <Check size={14} style={{ opacity: state.settings.showLineNumbers ? 1 : 0 }} /> Line Numbers
                </span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(() => updateSettings({ showStatusBar: !state.settings.showStatusBar }))}
              >
                <span className="menu-item-left">
                  <Check size={14} style={{ opacity: state.settings.showStatusBar ? 1 : 0 }} /> Status Bar
                </span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => runAndClose(() => updateSettings({ showPreview: !state.settings.showPreview }))}
              >
                <span className="menu-item-left">
                  <Check size={14} style={{ opacity: state.settings.showPreview ? 1 : 0 }} /> Markdown Preview
                </span>
              </button>
              <div className="menu-divider" />
              <button type="button" className="menu-item" onClick={() => runAndClose(toggleZenMode)}>
                <span className="menu-item-left">Zen Focus Mode</span>
                <span className="menu-shortcut">F11</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => setModal('settings'))}>
                <span className="menu-item-left"><Settings size={14} /> Preferences...</span>
              </button>
            </div>
          )}
        </div>

        <div className="menu-trigger-wrap">
          <button
            type="button"
            className={`menu-trigger ${openMenu === 'help' ? 'open' : ''}`}
            onClick={() => setOpenMenu(openMenu === 'help' ? null : 'help')}
            onMouseEnter={() => openMenu && setOpenMenu('help')}
          >
            Help
          </button>
          {openMenu === 'help' && (
            <div className="menu-dropdown" role="menu">
              <button type="button" className="menu-item" onClick={() => runAndClose(() => setModal('shortcuts'))}>
                <span className="menu-item-left"><HelpCircle size={14} /> Keyboard Shortcuts</span>
              </button>
              <button type="button" className="menu-item" onClick={() => runAndClose(() => setModal('about'))}>
                <span className="menu-item-left">About NotePad Studio</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="menubar-quick">
        {state.statusMessage && (
          <span className="toast-pill" role="status">
            {state.statusMessage}
          </span>
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={() => void saveFile(true, false)}
          title="Save / Export (Ctrl+S)"
          aria-label="Save"
        >
          <Save size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => openFind(false)}
          title="Find (Ctrl+F)"
          aria-label="Find"
        >
          <Search size={14} />
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setModal('settings')}
          title="Preferences & Themes"
          aria-label="Preferences"
        >
          <Settings size={14} />
        </button>
      </div>
    </nav>
  );
}
