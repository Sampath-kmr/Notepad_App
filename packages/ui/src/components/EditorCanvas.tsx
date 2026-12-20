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
  Save,
  Search,
  Share2,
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

const TINT_OPTIONS: Array<{ id: FolderColor; label: string; hex: string }> = [
  { id: 'yellow', label: 'Warm Yellow', hex: '#fdf4bf' },
  { id: 'pink', label: 'Soft Pink', hex: '#fcebeb' },
  { id: 'blue', label: 'Sky Blue', hex: '#e6f4fe' },
  { id: 'green', label: 'Mint Green', hex: '#e7f6ec' },
];

type DockTray = 'none' | 'ai' | 'tint' | 'typography' | 'more';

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
    deleteTabs,
    undo,
    redo,
    focusEditor,
    showToast,
  } = useNotepad();

  const gutterRef = useRef<HTMLDivElement | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const [dockTray, setDockTray] = useState<DockTray>('none');
  const { settings } = state;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setDockTray('none');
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

  const wrapSelection = (before: string, after = before) => {
    const el = editorRef.current;
    const start = el ? el.selectionStart : activeTab.cursorOffset;
    const end = el ? el.selectionEnd : activeTab.cursorOffset;
    const selected = activeTab.content.slice(start, end) || 'text';
    const next =
      activeTab.content.slice(0, start) +
      before +
      selected +
      after +
      activeTab.content.slice(end);
    const cursorPos = start + before.length + selected.length + after.length;
    updateContent(next, cursorPos);
    focusEditor(start + before.length, start + before.length + selected.length);
  };

  const convertLinesToChecklist = () => {
    const lines = activeTab.content
      .split('\n')
      .map((l) => {
        const trimmed = l.trim();
        if (!trimmed || trimmed.startsWith('- [ ]') || trimmed.startsWith('- [x]')) return l;
        return `- [ ] ${trimmed}`;
      })
      .join('\n');
    updateContent(lines, lines.length);
    setDockTray('none');
    showToast('Converted lines to checklist');
  };

  const cleanSpacing = () => {
    const cleaned = activeTab.content
      .split('\n')
      .map((l) => l.trimEnd())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    updateContent(cleaned, cleaned.length);
    setDockTray('none');
    showToast('Cleaned spacing');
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

    // Smart Enter continuation for checklists & bullet lists
    if (e.key === 'Enter' && !e.shiftKey && el.selectionStart === el.selectionEnd) {
      const pos = el.selectionStart;
      const lineStart = activeTab.content.lastIndexOf('\n', pos - 1) + 1;
      const currentLine = activeTab.content.slice(lineStart, pos);
      const checklistMatch = /^(\s*-\s\[[ x]\]\s)(.*)$/.exec(currentLine);
      const bulletMatch = /^(\s*[-*]\s)(.*)$/.exec(currentLine);

      if (checklistMatch) {
        e.preventDefault();
        if (checklistMatch[2].trim() === '') {
          // Empty checklist line -> exit checklist
          const next = activeTab.content.slice(0, lineStart) + activeTab.content.slice(pos);
          updateContent(next, lineStart);
          focusEditor(lineStart);
        } else {
          insertSnippet(`\n${checklistMatch[1].replace('[x]', '[ ]')}`);
        }
        return;
      }

      if (bulletMatch) {
        e.preventDefault();
        if (bulletMatch[2].trim() === '') {
          const next = activeTab.content.slice(0, lineStart) + activeTab.content.slice(pos);
          updateContent(next, lineStart);
          focusEditor(lineStart);
        } else {
          insertSnippet(`\n${bulletMatch[1]}`);
        }
        return;
      }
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
            className={`vivo-icon-btn ${settings.showPreview ? 'active' : ''}`}
            onClick={() => updateSettings({ showPreview: !settings.showPreview })}
            aria-label={settings.showPreview ? 'Hide Markdown Preview' : 'Show Markdown Preview'}
            title={settings.showPreview ? 'Hide Preview' : 'Markdown Preview'}
          >
            <Eye size={19} />
          </button>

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

      {/* Bottom 7-Icon Formatting Dock + Contextual Sub-Bars */}
      <div className="mobile-dock-wrap" ref={dockRef}>
        {dockTray === 'ai' && (
          <div className="dock-subbar" role="region" aria-label="Smart note tools">
            <button type="button" className="dock-pill-btn" onClick={convertLinesToChecklist}>
              Make Checklist
            </button>
            <button type="button" className="dock-pill-btn" onClick={cleanSpacing}>
              Clean Spacing
            </button>
            <button
              type="button"
              className="dock-pill-btn"
              onClick={() => {
                insertSnippet('## Summary\n- ');
                setDockTray('none');
              }}
            >
              Outline
            </button>
            <button
              type="button"
              className="dock-pill-btn"
              onClick={() => {
                insertSnippet(formatTimestampForNotepad());
                setDockTray('none');
              }}
            >
              Timestamp
            </button>
          </div>
        )}

        {dockTray === 'tint' && (
          <div className="dock-subbar" role="region" aria-label="Note card color">
            {TINT_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`tint-swatch-pill ${activeTab.cardColor === t.id ? 'active' : ''}`}
                onClick={() => {
                  setTabCardColor(activeTab.id, t.id);
                  showToast(`Color: ${t.label}`);
                }}
              >
                <span className="tint-circle" style={{ background: t.hex }} />
                <span>{t.label.split(' ')[1]}</span>
              </button>
            ))}
          </div>
        )}

        {dockTray === 'typography' && (
          <div className="dock-subbar" role="region" aria-label="Text formatting">
            {(['sans', 'mono', 'serif'] as FontFamilyId[]).map((fam) => (
              <button
                key={fam}
                type="button"
                className={`dock-pill-btn ${settings.fontFamily === fam ? 'active' : ''}`}
                onClick={() => updateSettings({ fontFamily: fam })}
              >
                {fam === 'sans' ? 'Sans' : fam === 'mono' ? 'Mono' : 'Serif'}
              </button>
            ))}
            <button
              type="button"
              className="dock-pill-btn"
              onClick={() => updateSettings({ fontSize: Math.max(13, settings.fontSize - 1) })}
            >
              A-
            </button>
            <button
              type="button"
              className="dock-pill-btn"
              onClick={() => updateSettings({ fontSize: Math.min(24, settings.fontSize + 1) })}
            >
              A+
            </button>
            <button type="button" className="dock-pill-btn" onClick={() => wrapSelection('**')}>
              Bold
            </button>
            <button type="button" className="dock-pill-btn" onClick={() => wrapSelection('*')}>
              Italic
            </button>
            <button type="button" className="dock-pill-btn" onClick={() => wrapSelection('`')}>
              Code
            </button>
            <button
              type="button"
              className="dock-pill-btn"
              onClick={() => insertSnippet(activeTab.content === '' || activeTab.content.endsWith('\n') ? '# ' : '\n# ')}
            >
              H1
            </button>
          </div>
        )}

        {dockTray === 'more' && (
          <div className="menu-dropdown dock-popup-menu">
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setDockTray('none');
                togglePinTab(activeTab.id);
              }}
            >
              <span className="menu-item-left"><ArrowUpToLine size={14} /> {activeTab.pinned ? 'Unpin Note' : 'Pin Note'}</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setDockTray('none');
                insertSnippet(formatTimestampForNotepad());
              }}
            >
              <span className="menu-item-left"><Clock size={14} /> Insert Timestamp</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setDockTray('none');
                updateSettings({ showPreview: !settings.showPreview });
              }}
            >
              <span className="menu-item-left"><Eye size={14} /> {settings.showPreview ? 'Hide Preview' : 'Markdown Preview'}</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setDockTray('none');
                openFind(false);
              }}
            >
              <span className="menu-item-left"><Search size={14} /> Find &amp; Replace</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setDockTray('none');
                void saveFile(true, false);
              }}
            >
              <span className="menu-item-left"><Save size={14} /> Export File</span>
            </button>
            <button
              type="button"
              className="menu-item"
              onClick={() => {
                setDockTray('none');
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
                setDockTray('none');
                deleteTabs([activeTab.id]);
                setMobilePanel('list');
              }}
            >
              <span className="menu-item-left"><Trash2 size={14} /> Move to Trash</span>
            </button>
          </div>
        )}

        <div className="mobile-editor-dock" role="toolbar" aria-label="Formatting toolbar">
          <button
            type="button"
            className={`vivo-icon-btn ${dockTray === 'ai' ? 'active' : ''}`}
            onClick={() => setDockTray(dockTray === 'ai' ? 'none' : 'ai')}
            aria-label="Smart note helpers"
            title="AI & Smart Helpers"
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
              <text
                x="12"
                y="15"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fill="currentColor"
                fontFamily="var(--font-ui)"
              >
                AI
              </text>
              <path d="M18.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" fill="currentColor" />
            </svg>
          </button>

          <button
            type="button"
            className={`vivo-icon-btn ${dockTray === 'tint' ? 'active' : ''}`}
            onClick={() => setDockTray(dockTray === 'tint' ? 'none' : 'tint')}
            aria-label="Change note color"
            title="Card Tint"
          >
            <LayoutGrid size={19} />
          </button>

          <button
            type="button"
            className={`vivo-icon-btn ${dockTray === 'typography' ? 'active' : ''}`}
            onClick={() => setDockTray(dockTray === 'typography' ? 'none' : 'typography')}
            aria-label="Text formatting"
            title="Typography (Aa)"
            style={{ fontWeight: 600, fontSize: 16 }}
          >
            Aa
          </button>

          <button
            type="button"
            className="vivo-icon-btn"
            onClick={() => {
              setDockTray('none');
              insertSnippet(
                activeTab.content === '' || activeTab.content.endsWith('\n') ? '- ' : '\n- ',
              );
            }}
            aria-label="Insert bullet list"
            title="Bullet List"
          >
            <AlignLeft size={19} />
          </button>

          <button
            type="button"
            className="vivo-icon-btn"
            onClick={() => {
              setDockTray('none');
              insertSnippet(
                activeTab.content === '' || activeTab.content.endsWith('\n') ? '- [ ] ' : '\n- [ ] ',
              );
            }}
            aria-label="Insert checklist"
            title="Checklist"
          >
            <CheckSquare size={19} />
          </button>

          <button
            type="button"
            className="vivo-icon-btn"
            onClick={() => {
              setDockTray('none');
              void openFile();
            }}
            aria-label="Import file"
            title="Import File"
          >
            <ImageIcon size={19} />
          </button>

          <button
            type="button"
            className={`vivo-icon-btn ${dockTray === 'more' ? 'active' : ''}`}
            onClick={() => setDockTray(dockTray === 'more' ? 'none' : 'more')}
            aria-label="More note tools"
            title="More"
          >
            {dockTray === 'more' ? <MoreHorizontal size={20} /> : <PlusCircle size={20} />}
          </button>
        </div>
      </div>
    </main>
  );
}
