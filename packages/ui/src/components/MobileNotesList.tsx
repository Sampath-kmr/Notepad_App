import { useMemo, useState } from 'react';
import {
  ArrowUpToLine,
  ListFilter,
  Plus,
  Search,
  StickyNote,
  X,
} from 'lucide-react';
import { filterDocumentsByFolder, isTabDirty } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';
import { FolderBadgeIcon } from './MobileFoldersDrawer';

type SortMode = 'pinned' | 'newest' | 'title';

function formatNoteDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.getFullYear() === now.getFullYear()) {
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
  }
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

export function MobileNotesList() {
  const {
    state,
    switchTab,
    newTab,
    setDrawerOpen,
    showToast,
  } = useNotepad();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('pinned');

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

      <div className={`vivo-search-collapse ${searchOpen ? 'open' : ''}`}>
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
        {notes.map((tab) => {
          const dirty = isTabDirty(tab);
          const snippet =
            tab.content
              .split('\n')
              .map((l) => l.trim())
              .find((l) => l.length > 0 && !l.startsWith('#')) ?? 'No additional text';

          return (
            <button
              key={tab.id}
              type="button"
              className={`pastel-note-card tone-${tab.cardColor ?? 'yellow'} ${tab.id === state.activeTabId ? 'selected' : ''}`}
              onClick={() => switchTab(tab.id)}
            >
              <div className="pastel-card-title-row">
                <span className="pastel-card-title">{tab.title.trim() || 'Untitled note'}</span>
                {dirty && <span className="dirty-indicator" title="Draft" />}
              </div>
              <div className="pastel-card-snippet">{snippet}</div>
              <div className="pastel-card-meta">
                <span className="pastel-date-pill">{formatNoteDate(tab.updatedAt)}</span>
                {tab.pinned && (
                  <span className="pastel-pin-pill" title="Pinned" aria-label="Pinned">
                    <ArrowUpToLine size={11} />
                  </span>
                )}
              </div>
            </button>
          );
        })}

        {notes.length === 0 && (
          <div className="empty-folder-box">
            <p>No notes in {folderTitle}.</p>
          </div>
        )}
      </div>

      <button
        type="button"
        className="mobile-fab"
        onClick={() => newTab(undefined, '')}
        aria-label="Create new note"
        title="New Note"
      >
        <Plus size={26} strokeWidth={2.2} />
      </button>
    </section>
  );
}
