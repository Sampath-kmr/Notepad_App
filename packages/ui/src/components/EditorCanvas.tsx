import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  ArrowUpToLine,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  Eye,
  Image as ImageIcon,
  LayoutGrid,
  MoreHorizontal,
  PlusCircle,
  Redo2,
  Search,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import {
  computeCursorPosition,
  computeDocumentStats,
  formatTimestampForNotepad,
  isTabDirty,
  renderMarkdownToHtml,
  type FolderColor,
} from '@notepad/core';
import type { FontFamilyId } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { FindReplaceBar } from './FindReplaceBar';

const FONT_MAP: Record<FontFamilyId, string> = {
  mono: 'var(--font-mono)',
  sans: 'var(--font-ui)',
  serif: 'var(--font-serif)',
};

const CARD_TONE_CYCLE: FolderColor[] = ['yellow', 'pink', 'blue', 'green'];

function formatEditorMetaDate(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}/${dd}/${yyyy}, ${hh}:${min}`;
}

export function EditorCanvas() {
  const {
    state,
    activeTab,
    editorRef,
    updateContent,
    updateCursor,
    renameTab,
    togglePinTab,
    setTabCardColor,
    setMobilePanel,
    setModal,
    updateSettings,
    openFind,
    openFile,
    saveFile,
    shareActiveDocument,
    closeTab,
    undo,
    redo,
    focusEditor,
    showToast,
  } = useNotepad();

  const gutterRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const { settings } = state;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const computedFontSize = Math.round((settings.fontSize * settings.zoomPercent) / 100);
  const lineHeightPx = Math.round(computedFontSize * 1.65);

  const lineCount = useMemo(
    () => (activeTab.content === '' ? 1 : activeTab.content.split('\n').length),
    [activeTab.content],
  );

  const cursor = useMemo(
    () => computeCursorPosition(activeTab.content, activeTab.cursorOffset),
    [activeTab.content, activeTab.cursorOffset],
  );

  const stats = useMemo(
    () => computeDocumentStats(activeTab.content),
    [activeTab.content],
  );

  const dirty = isTabDirty(activeTab);

  const currentFolderName = useMemo(() => {
    if (!activeTab.folderId) return 'Uncategorized';
    return state.folders.find((f) => f.id === activeTab.folderId)?.name ?? 'Uncategorized';
  }, [activeTab.folderId, state.folders]);

  const markdownHtml = useMemo(
    () => (settings.showPreview ? renderMarkdownToHtml(activeTab.content) : ''),
    [activeTab.content, settings.showPreview],
  );

  const syncGutterScroll = () => {
    if (gutterRef.current && editorRef.current) {
      gutterRef.current.scrollTop = editorRef.current.scrollTop;
    }
  };

  const insertSnippet = (snippet: string) => {
    const el = editorRef.current;
    const start = el ? el.selectionStart : activeTab.cursorOffset;
    const end = el ? el.selectionEnd : activeTab.cursorOffset;
    const next = activeTab.content.slice(0, start) + snippet + activeTab.content.slice(end);
    const nextCursor = start + snippet.length;
    updateContent(next, nextCursor);
    focusEditor(nextCursor);
  };

  const cycleCardColor = () => {
    const cur = activeTab.cardColor ?? 'yellow';
    const next = CARD_TONE_CYCLE[(CARD_TONE_CYCLE.indexOf(cur) + 1) % CARD_TONE_CYCLE.length];
    setTabCardColor(activeTab.id, next);
    showToast(`Card tint: ${next}`);
  };

  const cycleFontFamily = () => {
    const order: FontFamilyId[] = ['sans', 'mono', 'serif'];
    const next = order[(order.indexOf(settings.fontFamily) + 1) % order.length];
    updateSettings({ fontFamily: next });
    showToast(`Font: ${next}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;

    if (e.key === 'Tab') {
      e.preventDefault();
      const indent = ' '.repeat(settings.tabSize);
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = activeTab.content.slice(0, start) + indent + activeTab.content.slice(end);
      const nextCursor = start + indent.length;
      updateContent(next, nextCursor);
      focusEditor(nextCursor);
      return;
    }

    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
      return;
    }
    if (mod && (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey))) {
      e.preventDefault();
      redo();
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    e.preventDefault();
    const text = await file.text();
    if (activeTab.content === '' && activeTab.savedContent === '') {
      renameTab(activeTab.id, file.name);
      updateContent(text, 0);
      showToast(`Loaded ${file.name}`);
    } else {
      updateContent(activeTab.content + (activeTab.content ? '\n' : '') + text);
      showToast(`Inserted ${file.name}`);
    }
  };

  return (
    <main
      className="editor-stage"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => void handleDrop(e)}
    >
      {/* Mobile Top Bar: < Back | Undo, Redo, Checkmark */}
      <div className="mobile-editor-topbar">
        <button
          type="button"
          className="vivo-icon-btn"
          onClick={() => setMobilePanel('list')}
          aria-label="Back to notes"
        >
          <ArrowLeft size={21} />
        </button>

        <div className="mobile-editor-top-actions">
          <button
            type="button"
            className="vivo-icon-btn"
            disabled={activeTab.undoStack.length === 0}
            onClick={() => {
              undo();
              focusEditor();
            }}
            aria-label="Undo"
            title="Undo"
          >
            <Undo2 size={19} />
          </button>

          <button
            type="button"
            className="vivo-icon-btn"
            disabled={activeTab.redoStack.length === 0}
            onClick={() => {
              redo();
              focusEditor();
            }}
            aria-label="Redo"
            title="Redo"
          >
            <Redo2 size={19} />
          </button>

          <button
            type="button"
            className={`vivo-icon-btn ${dirty ? 'save-ready' : 'save-muted'}`}
            onClick={() => {
              void saveFile(false, false);
              setMobilePanel('list');
            }}
            aria-label="Save and done"
            title="Done"
          >
            <Check size={21} />
          </button>
        </div>
      </div>

      {/* Mobile Title + Single Metadata Line (Date | Characters | Folder ⌄) */}
      <div className="mobile-note-header">
        <input
          className="mobile-note-title-field"
          value={activeTab.title}
          placeholder="Title"
          aria-label="Note title"
          onChange={(e) => renameTab(activeTab.id, e.target.value)}
        />

        <div className="mobile-note-meta-line">
          <span>{formatEditorMetaDate(activeTab.updatedAt)}</span>
          <span className="meta-pipe">|</span>
          <span>
            {stats.characters} {stats.characters === 1 ? 'character' : 'characters'}
          </span>
          <span className="meta-pipe">|</span>
          <button
            type="button"
            className="folder-picker-trigger"
            onClick={() => setModal('folder-picker')}
            aria-label="Change note folder"
          >
            <span>{currentFolderName}</span>
            <ChevronDown size={13} />
          </button>
        </div>
      </div>

      <FindReplaceBar />

      <div className="editor-split-body">
        <div className="editor-pane">
          {settings.showLineNumbers && (
            <div
              ref={gutterRef}
              className="line-gutter"
              aria-hidden="true"
              style={{
                fontSize: `${Math.max(11, computedFontSize - 2)}px`,
                lineHeight: `${lineHeightPx}px`,
              }}
            >
              {Array.from({ length: lineCount }, (_, idx) => {
                const ln = idx + 1;
                return (
                  <span
                    key={ln}
                    className={`line-gutter-num ${ln === cursor.line ? 'active-line' : ''}`}
                    style={{ height: `${lineHeightPx}px` }}
                  >
                    {ln}
                  </span>
                );
              })}
            </div>
          )}

          <textarea
            ref={editorRef}
            className="editor-textarea"
            aria-label="Document editor"
            value={activeTab.content}
            spellCheck={settings.spellCheck}
            wrap={settings.wordWrap ? 'soft' : 'off'}
            onScroll={syncGutterScroll}
            onChange={(e) => updateContent(e.target.value, e.target.selectionStart)}
            onSelect={(e) => updateCursor(e.currentTarget.selectionStart)}
            onClick={(e) => updateCursor(e.currentTarget.selectionStart)}
            onKeyUp={(e) => updateCursor(e.currentTarget.selectionStart)}
            onKeyDown={handleKeyDown}
            style={{
              fontFamily: FONT_MAP[settings.fontFamily],
              fontSize: `${computedFontSize}px`,
              lineHeight: `${lineHeightPx}px`,
              tabSize: settings.tabSize,
              whiteSpace: settings.wordWrap ? 'pre-wrap' : 'pre',
            }}
          />
        </div>

        {settings.showPreview && (
          <section className="preview-pane" aria-label="Markdown live preview">
            <span className="preview-badge">Markdown Preview</span>
            <div
              className="preview-content"
              dangerouslySetInnerHTML={{ __html: markdownHtml }}
            />
          </section>
        )}
      </div>

      {/* Bottom 7-Icon Formatting & Action Dock matching provided image */}
      <div className="mobile-editor-dock" role="toolbar" aria-label="Formatting toolbar">
        <button
          type="button"
          className="vivo-icon-btn"
          onClick={() => insertSnippet('## Summary\n- ')}
          aria-label="Quick template"
          title="Quick Outline"
        >
          <Sparkles size={19} />
        </button>

        <button
          type="button"
          className="vivo-icon-btn"
          onClick={cycleCardColor}
          aria-label="Change note color"
          title="Card Tint"
        >
          <LayoutGrid size={19} />
        </button>

        <button
          type="button"
          className="vivo-icon-btn"
          onClick={cycleFontFamily}
          aria-label="Cycle font style"
          title="Typography (Aa)"
          style={{ fontWeight: 600, fontSize: 16 }}
        >
          Aa
        </button>

        <button
          type="button"
          className="vivo-icon-btn"
          onClick={() => insertSnippet(' '.repeat(settings.tabSize))}
          aria-label="Indent"
          title="Indent"
        >
          <AlignLeft size={19} />
        </button>

        <button
          type="button"
          className="vivo-icon-btn"
          onClick={() => insertSnippet('\n- [ ] ')}
          aria-label="Insert checklist"
          title="Insert Checklist"
        >
          <CheckSquare size={19} />
        </button>

        <button
          type="button"
          className="vivo-icon-btn"
          onClick={() => void openFile()}
          aria-label="Import file"
          title="Import Text / Image Reference"
        >
          <ImageIcon size={19} />
        </button>

        <div className="overflow-wrap" ref={menuRef}>
          <button
            type="button"
            className="vivo-icon-btn"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="More note tools"
            title="More"
          >
            {menuOpen ? <MoreHorizontal size={20} /> : <PlusCircle size={20} />}
          </button>

          {menuOpen && (
            <div className="menu-dropdown dock-popup-menu">
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  togglePinTab(activeTab.id);
                }}
              >
                <span className="menu-item-left"><ArrowUpToLine size={14} /> {activeTab.pinned ? 'Unpin Note' : 'Pin Note'}</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  insertSnippet(formatTimestampForNotepad());
                }}
              >
                <span className="menu-item-left"><Clock size={14} /> Insert Timestamp</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  updateSettings({ showPreview: !settings.showPreview });
                }}
              >
                <span className="menu-item-left"><Eye size={14} /> {settings.showPreview ? 'Hide Preview' : 'Markdown Preview'}</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  openFind(false);
                }}
              >
                <span className="menu-item-left"><Search size={14} /> Find &amp; Replace</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  void saveFile(true, false);
                }}
              >
                <span className="menu-item-left"><Save size={14} /> Export File</span>
              </button>
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  void shareActiveDocument();
                }}
              >
                <span className="menu-item-left"><Share2 size={14} /> Share</span>
              </button>
              <div className="menu-divider" />
              <button
                type="button"
                className="menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  closeTab(activeTab.id);
                  setMobilePanel('list');
                }}
              >
                <span className="menu-item-left"><Trash2 size={14} /> Delete Note</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
