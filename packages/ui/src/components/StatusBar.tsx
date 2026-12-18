import { useMemo } from 'react';
import { CheckCircle2, CircleDot } from 'lucide-react';
import {
  computeCursorPosition,
  computeDocumentStats,
  isTabDirty,
} from '@notepad/core';
import { useNotepad } from '../NotepadProvider';

export function StatusBar() {
  const { state, activeTab, setModal, zoomReset, setLineEnding } = useNotepad();

  const cursor = useMemo(
    () => computeCursorPosition(activeTab.content, activeTab.cursorOffset),
    [activeTab.content, activeTab.cursorOffset],
  );
  const stats = useMemo(() => computeDocumentStats(activeTab.content), [activeTab.content]);

  if (!state.settings.showStatusBar || state.isZenMode) {
    return null;
  }

  const dirty = isTabDirty(activeTab);

  return (
    <footer className="statusbar" aria-label="Document status bar">
      <div className="statusbar-group">
        <button
          type="button"
          className="status-chip"
          onClick={() => setModal('goto')}
          title="Go To Line (Ctrl+G)"
        >
          Ln {cursor.line}, Col {cursor.column}
        </button>

        <span className="status-sep" />

        <span className="status-chip">
          {stats.words} {stats.words === 1 ? 'word' : 'words'} · {stats.characters}{' '}
          {stats.characters === 1 ? 'char' : 'chars'}
        </span>
      </div>

      <div className="statusbar-group">
        <span className={`status-chip save-badge ${dirty ? 'unsaved' : 'saved'}`}>
          {dirty ? (
            <>
              <CircleDot size={12} /> Draft
            </>
          ) : (
            <>
              <CheckCircle2 size={12} /> Saved
            </>
          )}
        </span>

        <span className="status-sep" />

        <button
          type="button"
          className="status-chip"
          onClick={zoomReset}
          title="Reset Zoom (Ctrl+0)"
        >
          {state.settings.zoomPercent}%
        </button>

        <span className="status-sep" />

        <button
          type="button"
          className="status-chip"
          onClick={() => setLineEnding(activeTab.lineEnding === 'LF' ? 'CRLF' : 'LF')}
          title="Toggle Line Endings"
        >
          {activeTab.lineEnding}
        </button>

        <span className="status-sep" />
        <span className="status-chip">UTF-8</span>
      </div>
    </footer>
  );
}
