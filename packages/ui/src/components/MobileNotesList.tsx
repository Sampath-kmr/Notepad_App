import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { buildSearchSnippet, filterDocumentsByFolder, isTabDirty, type FolderColor } from '@notepad/core';
import { APP_UPDATES, CURRENT_APP_VERSION } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';
import { renderHighlightedText } from '../utils/highlightText';
import { FolderBadgeIcon } from './MobileFoldersDrawer';
import { PullToRefresh } from './PullToRefresh';

const SEEN_UPDATE_KEY = 'notepad_seen_update_version';
const LONG_PRESS_MS = 420;
const MOVE_CANCEL_PX = 10;

function readSeenUpdateVersion(): string | null {
  try {
    return window.localStorage.getItem(SEEN_UPDATE_KEY);
  } catch {
    return null;
  }
}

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
    restoreTabs,
    deleteTabsPermanently,
    emptyTrash,
    trashUndo,
    dismissTrashUndo,
    togglePinTab,
    setDrawerOpen,
    showToast,
    refreshWorkspace,
    registerOverlayBackHandler,
  } = useNotepad();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [pinnedOnlyFilter, setPinnedOnlyFilter] = useState(false);
  const [colorFilter, setColorFilter] = useState<FolderColor | 'all'>('all');
  const [notifOpen, setNotifOpen] = useState(false);
  const [hasUnreadUpdate, setHasUnreadUpdate] = useState(
    () => readSeenUpdateVersion() !== CURRENT_APP_VERSION,
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [removingIds, setRemovingIds] = useState<string[]>([]);

  const notifAnchorRef = useRef<HTMLDivElement | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const pressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressTriggeredRef = useRef(false);

  const selectionMode = selectedIds.length > 0;

  const activeFolderObj = useMemo(
    () => state.folders.find((f) => f.id === state.selectedFolder) ?? null,
    [state.folders, state.selectedFolder],
  );

  const isTrashView = state.selectedFolder === 'trash';

  const folderTitle =
    state.selectedFolder === 'all'
      ? 'All'
      : state.selectedFolder === 'uncategorized'
        ? 'Uncategorized'
        : state.selectedFolder === 'trash'
          ? 'Trash'
          : activeFolderObj?.name ?? 'All';

  const notes = useMemo(() => {
    const scoped = filterDocumentsByFolder(state.tabs, state.selectedFolder, state.folders);
    const q = query.trim().toLowerCase();
    const filtered = scoped.filter((t) => {
      if (pinnedOnlyFilter && !t.pinned) return false;
      if (colorFilter !== 'all' && t.cardColor !== colorFilter) return false;
      if (!q) return true;
      return t.title.toLowerCase().includes(q) || t.content.toLowerCase().includes(q);
    });

    return filtered.slice().sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [colorFilter, pinnedOnlyFilter, query, state.folders, state.selectedFolder, state.tabs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (notifOpen) setNotifOpen(false);
      else if (selectionMode) setSelectedIds([]);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notifOpen, selectionMode]);

  useEffect(() => {
    if (!notifOpen) return;
    const unregisterBack = registerOverlayBackHandler(() => {
      setNotifOpen(false);
      return true;
    });
    const onOutside = (e: MouseEvent) => {
      if (notifAnchorRef.current && !notifAnchorRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => {
      unregisterBack();
      document.removeEventListener('mousedown', onOutside);
    };
  }, [notifOpen, registerOverlayBackHandler]);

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
    if (isTrashView) return;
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
      if (isTrashView) {
        deleteTabsPermanently(toDelete);
      } else {
        deleteTabs(toDelete);
      }
      setRemovingIds([]);
      setSelectedIds([]);
    }, 230);
  };

  const toggleNotifications = () => {
    setNotifOpen((prev) => {
      const next = !prev;
      if (next) {
        setHasUnreadUpdate(false);
        try {
          window.localStorage.setItem(SEEN_UPDATE_KEY, CURRENT_APP_VERSION);
        } catch {
          // Ignore storage write errors in restricted contexts
        }
      }
      return next;
    });
  };

  return (
    <PullToRefresh
      className="mobile-notes-list-view"
      ariaLabel="Notes list"
      scrollSelector=".list-cards-scroll"
      disabled={selectionMode || notifOpen}
      refreshLabel="Refreshing notes..."
      onRefresh={async () => {
        await refreshWorkspace();
        showToast('Notes refreshed');
      }}
    >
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
              {isTrashView ? (
                <Trash2 size={18} color="#f87171" />
              ) : activeFolderObj ? (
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
            {isTrashView && notes.length > 0 && (
              <button
                type="button"
                className="trash-empty-btn"
                onClick={emptyTrash}
                aria-label="Empty Trash"
              >
                Empty
              </button>
            )}
            <button
              type="button"
              className={`vivo-icon-btn ${searchOpen ? 'active' : ''}`}
              onClick={() => {
                setNotifOpen(false);
                setSearchOpen((prev) => !prev);
                if (searchOpen) {
                  setQuery('');
                  setPinnedOnlyFilter(false);
                  setColorFilter('all');
                }
              }}
              aria-label="Search notes"
              title="Search"
            >
              {searchOpen ? <X size={20} /> : <Search size={21} />}
            </button>

            <div className="notif-anchor" ref={notifAnchorRef}>
              <button
                type="button"
                className={`vivo-icon-btn notif-trigger-btn ${notifOpen ? 'active' : ''}`}
                onClick={toggleNotifications}
                aria-label={hasUnreadUpdate ? 'Notifications (new update available)' : 'Notifications'}
                aria-haspopup="dialog"
                aria-expanded={notifOpen}
                title={`Updates (v${CURRENT_APP_VERSION})`}
              >
                <Bell size={21} />
                {hasUnreadUpdate && (
                  <span className="notif-badge-dot" aria-hidden="true" />
                )}
              </button>

              {notifOpen && (
                <div
                  className="notif-popover"
                  role="dialog"
                  aria-label="App updates"
                >
                  <div className="notif-popover-head">
                    <div className="notif-popover-title-row">
                      <Sparkles size={14} className="notif-popover-spark" aria-hidden="true" />
                      <span className="notif-popover-heading">Notifications</span>
                      <span className="notif-version-pill">v{CURRENT_APP_VERSION}</span>
                    </div>
                    <button
                      type="button"
                      className="notif-close-btn"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Close notifications"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="notif-list">
                    {APP_UPDATES.map((item, idx) => (
                      <article
                        key={item.version}
                        className={`notif-card ${idx === 0 ? 'latest' : ''}`}
                      >
                        <div className="notif-card-top">
                          <span className="notif-card-title">{item.title}</span>
                          {idx === 0 && <span className="notif-new-tag">New</span>}
                        </div>
                        <p className="notif-card-summary">{item.summary}</p>
                        <p className="notif-whatsnew-label">What&apos;s new</p>
                        <ul className="notif-card-points">
                          {item.highlights.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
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
          <div className="search-filter-row" role="group" aria-label="Filter notes">
            <div className="search-filter-pills">
              <button
                type="button"
                className={`search-filter-chip ${!pinnedOnlyFilter && colorFilter === 'all' ? 'active' : ''}`}
                onClick={() => {
                  setPinnedOnlyFilter(false);
                  setColorFilter('all');
                }}
              >
                All
              </button>
              <button
                type="button"
                className={`search-filter-chip ${pinnedOnlyFilter ? 'active' : ''}`}
                onClick={() => setPinnedOnlyFilter((prev) => !prev)}
              >
                <Pin size={11} strokeWidth={2.3} aria-hidden="true" />
                <span>Pinned</span>
              </button>
            </div>

            <div className="search-color-group" aria-label="Filter by note color">
              {(['yellow', 'pink', 'blue', 'green'] as FolderColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`search-color-dot tone-${c} ${colorFilter === c ? 'active' : ''}`}
                  aria-label={`Filter ${c} notes`}
                  aria-pressed={colorFilter === c}
                  onClick={() => setColorFilter((prev) => (prev === c ? 'all' : c))}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="list-cards-scroll">
        {notes.map((tab, idx) => {
          const dirty = isTabDirty(tab);
          const isChecked = selectedIds.includes(tab.id);
          const isRemoving = removingIds.includes(tab.id);
          const snippet = buildSearchSnippet(tab.content, query);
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
                ) : isTrashView ? (
                  <div className="trash-card-actions">
                    <button
                      type="button"
                      className="trash-action-btn restore"
                      aria-label={`Restore ${noteTitle}`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        restoreTabs([tab.id]);
                      }}
                    >
                      <RotateCcw size={13} />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      className="trash-action-btn erase"
                      aria-label={`Delete ${noteTitle} forever`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteTabsPermanently([tab.id]);
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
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
                <span className="pastel-card-title">{renderHighlightedText(noteTitle, query)}</span>
              </div>
              <div className="pastel-card-snippet">{renderHighlightedText(snippet, query)}</div>
            </div>
          );
        })}

        {notes.length === 0 && (
          <div className="empty-folder-box">
            <p>{isTrashView ? 'Trash is empty.' : `No notes in ${folderTitle}.`}</p>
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
          <span>{isTrashView ? `Erase (${selectedIds.length})` : `Delete (${selectedIds.length})`}</span>
        </button>
      </div>

      {trashUndo && !selectionMode && !isTrashView && (
        <div className="trash-undo-bar" role="status" aria-live="polite">
          <span className="trash-undo-text">{trashUndo.label}</span>
          <button
            type="button"
            className="trash-undo-btn"
            onClick={() => restoreTabs(trashUndo.tabIds)}
          >
            Undo
          </button>
          <button
            type="button"
            className="trash-undo-close"
            onClick={dismissTrashUndo}
            aria-label="Dismiss undo notice"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {!isTrashView && (
        <button
          type="button"
          className={`mobile-fab notes-fab-attract ${selectionMode ? 'fab-hidden' : ''}`}
          onClick={() => newTab(undefined, '')}
          aria-label="Create new note"
          title="New Note"
        >
          <Plus size={26} strokeWidth={2.4} />
        </button>
      )}
    </PullToRefresh>
  );
}
