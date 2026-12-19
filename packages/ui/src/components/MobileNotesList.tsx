import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCheck,
  ListFilter,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { filterDocumentsByFolder, isTabDirty } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';
import { FolderBadgeIcon } from './MobileFoldersDrawer';

type SortMode = 'pinned' | 'newest' | 'title';

const LONG_PRESS_MS = 420;
const MOVE_CANCEL_PX = 10;

function formatNoteDate(ts: number): string {
  const d = new Date(ts);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}/${mm}/${dd}`;
}

export function MobileNotesList() {
  const {
    state,
    switchTab,
    newTab,
    deleteTabs,
    togglePinTab,
    setDrawerOpen,
    showToast,
  } = useNotepad();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('pinned');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [removingIds, setRemovingIds] = useState<string[]>([]);

  const pressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  const selectionMode = selectedIds.length > 0;

  const activeFolderObj = useMemo(
    () => state.folders.find((f) => f.id === state.selectedFolder) ?? null,
    [state.folders, state.selectedFolder],
  );

  const folderTitle =
    state.selectedFolder === 'all'
      ? 'All'
      : state.selectedFolder === 'uncategorized'
        ? 'Uncategorized'
        : activeFolderObj?.name ?? 'All';

  const notes = useMemo(() => {
    const scoped = filterDocumentsByFolder(state.tabs, state.selectedFolder, state.folders);
    const q = query.trim().toLowerCase();
    const filtered = q
      ? scoped.filter(
          (t) =>
            t.title.toLowerCase().includes(q) ||
            t.content.toLowerCase().includes(q),
        )
      : scoped;

    return filtered.slice().sort((a, b) => {
      if (sortMode === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortMode === 'pinned' && a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [query, sortMode, state.folders, state.selectedFolder, state.tabs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectionMode) {
        setSelectedIds([]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectionMode]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  const clearPressTimer = () => {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
    pressOriginRef.current = null;
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, tabId: string) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    longPressTriggeredRef.current = false;
    pressOriginRef.current = { x: e.clientX, y: e.clientY };

    clearPressTimer();
    pressOriginRef.current = { x: e.clientX, y: e.clientY };
    pressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setSelectedIds((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(18);
      }
    }, LONG_PRESS_MS);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pressOriginRef.current) return;
    const dx = Math.abs(e.clientX - pressOriginRef.current.x);
    const dy = Math.abs(e.clientY - pressOriginRef.current.y);
    if (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX) {
      clearPressTimer();
    }
  };

  const handleCardClick = (tabId: string) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    if (selectionMode) {
      toggleSelectId(tabId);
      return;
    }
    switchTab(tabId);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === notes.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(notes.map((n) => n.id));
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const toDelete = [...selectedIds];
    setRemovingIds(toDelete);
    window.setTimeout(() => {
      deleteTabs(toDelete);
      setRemovingIds([]);
      setSelectedIds([]);
    }, 230);
  };

  const cycleSort = () => {
    const next: SortMode =
      sortMode === 'pinned' ? 'newest' : sortMode === 'newest' ? 'title' : 'pinned';
    setSortMode(next);
    const label =
      next === 'pinned' ? 'Pinned first' : next === 'newest' ? 'Newest first' : 'Title A–Z';
    showToast(`Sorted: ${label}`);
  };

  return (
    <section className="mobile-notes-list-view" aria-label="Notes list">
      {selectionMode ? (
        <header className="vivo-header selection-header" aria-label="Selection actions">
          <div className="selection-header-left">
            <button
              type="button"
              className="vivo-icon-btn"
              onClick={() => setSelectedIds([])}
              aria-label="Cancel selection"
              title="Cancel"
            >
              <X size={21} />
            </button>
            <span className="selection-count-title">
              {selectedIds.length} selected
            </span>
          </div>

          <div className="vivo-header-actions">
            <button
              type="button"
              className={`vivo-icon-btn ${selectedIds.length === notes.length ? 'active' : ''}`}
              onClick={toggleSelectAll}
              aria-label="Select all notes"
              title="Select all"
            >
              <CheckCheck size={20} />
            </button>
            <button
              type="button"
              className="vivo-icon-btn selection-delete-top"
              onClick={handleDeleteSelected}
              aria-label="Delete selected notes"
              title="Delete selected"
            >
              <Trash2 size={20} />
            </button>
          </div>
        </header>
      ) : (
        <header className="vivo-header">
          <button
            type="button"
            className="vivo-folder-trigger"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open Notes Folders"
          >
            <span className="vivo-dark-badge" aria-hidden="true">
              {activeFolderObj ? (
                <FolderBadgeIcon color={activeFolderObj.color} size={20} />
              ) : (
                <StickyNote size={19} color="#f5cc53" fill="#f5cc53" />
              )}
            </span>
            <span className="vivo-header-meta">
              <span className="vivo-folder-title">
                {folderTitle} <span className="vivo-caret">▸</span>
              </span>
              <span className="vivo-folder-count">
                {notes.length} {notes.length === 1 ? 'note' : 'notes'}
              </span>
            </span>
          </button>

          <div className="vivo-header-actions">
            <button
              type="button"
              className={`vivo-icon-btn ${searchOpen ? 'active' : ''}`}
              onClick={() => {
                setSearchOpen((prev) => !prev);
                if (searchOpen) setQuery('');
              }}
              aria-label="Search notes"
              title="Search"
            >
              {searchOpen ? <X size={20} /> : <Search size={21} />}
            </button>
            <button
              type="button"
              className="vivo-icon-btn"
              onClick={cycleSort}
              aria-label="Sort notes"
              title="Sort notes"
            >
              <ListFilter size={21} />
            </button>
          </div>
        </header>
      )}

      <div className={`vivo-search-collapse ${searchOpen && !selectionMode ? 'open' : ''}`}>
        <div className="vivo-search-collapse-inner">
          <div className="list-search-box">
            <Search size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              className="list-search-input"
              placeholder={`Search in ${folderTitle}...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="list-cards-scroll">
        {notes.map((tab, idx) => {
          const dirty = isTabDirty(tab);
          const isChecked = selectedIds.includes(tab.id);
          const isRemoving = removingIds.includes(tab.id);
          const snippet =
            tab.content
              .split('\n')
              .map((l) => l.trim())
              .find((l) => l.length > 0 && !l.startsWith('#')) ?? 'No additional text';
          const noteTitle = tab.title.trim() || 'Untitled note';

          return (
            <div
              key={tab.id}
              role="button"
              tabIndex={0}
              aria-label={noteTitle}
              className={`pastel-note-card note-card-anim tone-${tab.cardColor ?? 'yellow'} ${tab.pinned ? 'is-pinned' : ''} ${tab.id === state.activeTabId && !selectionMode ? 'selected' : ''} ${isChecked ? 'multi-selected' : ''} ${isRemoving ? 'removing' : ''}`}
              style={{ '--note-i': Math.min(idx, 8) } as CSSProperties}
              onPointerDown={(e) => handlePointerDown(e, tab.id)}
              onPointerMove={handlePointerMove}
              onPointerUp={clearPressTimer}
              onPointerCancel={clearPressTimer}
              onPointerLeave={clearPressTimer}
              onContextMenu={(e) => {
                e.preventDefault();
                if (!selectionMode) {
                  setSelectedIds([tab.id]);
                }
              }}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleCardClick(tab.id);
                }
              }}
              onClick={() => handleCardClick(tab.id)}
            >
              <div className="pastel-card-top-row">
                <div className="pastel-card-top-left">
                  <span className="pastel-date-pill">{formatNoteDate(tab.updatedAt)}</span>
                  {tab.pinned && <span className="pastel-pin-tag">Pinned</span>}
                  {!selectionMode && dirty && (
                    <span className="dirty-indicator" title="Draft" />
                  )}
                </div>

                {selectionMode ? (
                  <span
                    className={`select-check-circle ${isChecked ? 'checked' : ''}`}
                    aria-hidden="true"
                  >
                    {isChecked && <Check size={12} strokeWidth={3} />}
                  </span>
                ) : (
                  <button
                    type="button"
                    className={`pastel-pin-btn ${tab.pinned ? 'pinned' : ''}`}
                    aria-label={tab.pinned ? 'Unpin note' : 'Pin note'}
                    aria-pressed={tab.pinned}
                    title={tab.pinned ? 'Unpin from top' : 'Pin to top'}
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      const willPin = !tab.pinned;
                      togglePinTab(tab.id);
                      showToast(willPin ? 'Note pinned to top' : 'Note unpinned');
                    }}
                  >
                    <Pin
                      size={13}
                      strokeWidth={tab.pinned ? 2.3 : 2}
                      fill={tab.pinned ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </div>

              <div className="pastel-card-title-row">
                <span className="pastel-card-title">{noteTitle}</span>
              </div>
              <div className="pastel-card-snippet">{snippet}</div>
            </div>
          );
        })}

        {notes.length === 0 && (
          <div className="empty-folder-box">
            <p>No notes in {folderTitle}.</p>
          </div>
        )}
      </div>

      {/* Smooth Floating Delete Bar when notes are selected */}
      <div className={`selection-delete-dock ${selectionMode ? 'visible' : ''}`}>
        <button
          type="button"
          className="selection-delete-pill"
          onClick={handleDeleteSelected}
          aria-label="Delete selected"
        >
          <Trash2 size={17} />
          <span>Delete ({selectedIds.length})</span>
        </button>
      </div>

      <button
        type="button"
        className={`mobile-fab notes-fab-attract ${selectionMode ? 'fab-hidden' : ''}`}
        onClick={() => newTab(undefined, '')}
        aria-label="Create new note"
        title="New Note"
      >
        <Plus size={26} strokeWidth={2.4} />
      </button>
    </section>
  );
}
