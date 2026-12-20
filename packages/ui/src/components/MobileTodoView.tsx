import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  BellRing,
  Check,
  Circle,
  CircleCheck,
  ListFilter,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { TodoItem } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';
import { renderHighlightedText } from '../utils/highlightText';
import { PullToRefresh } from './PullToRefresh';

type TodoSort = 'recent' | 'alpha';

const EXIT_ANIMATION_MS = 240;

export function MobileTodoView() {
  const { state, toggleTodo, deleteTodo, setModal, showToast, refreshWorkspace } = useNotepad();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<TodoSort>('recent');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<TodoItem | null>(null);
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [popupToast, setPopupToast] = useState<{
    id: number;
    text: string;
    tone?: 'default' | 'restored';
  } | null>(null);

  const sortAnchorRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);

  const showPopupToast = (text: string, tone: 'default' | 'restored' = 'default') => {
    showToast(text);
    const nextId = ++toastIdRef.current;
    setPopupToast({ id: nextId, text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setPopupToast((current) => (current?.id === nextId ? null : current));
      toastTimerRef.current = null;
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingDelete) setPendingDelete(null);
        else if (sortMenuOpen) setSortMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete, sortMenuOpen]);

  useEffect(() => {
    if (!sortMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (sortAnchorRef.current && !sortAnchorRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [sortMenuOpen]);

  const { activeTodos, completedTodos } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? state.todos.filter((t) => t.text.toLowerCase().includes(q))
      : state.todos;

    const sorter = (a: (typeof filtered)[number], b: (typeof filtered)[number]) =>
      sortMode === 'alpha' ? a.text.localeCompare(b.text) : b.createdAt - a.createdAt;

    return {
      activeTodos: filtered.filter((t) => !t.completed).sort(sorter),
      completedTodos: filtered.filter((t) => t.completed).sort(sorter),
    };
  }, [query, sortMode, state.todos]);

  const selectSort = (mode: TodoSort) => {
    setSortMode(mode);
    setSortMenuOpen(false);
    showPopupToast(mode === 'alpha' ? 'Sorted: A–Z' : 'Sorted: Recent');
  };

  const handleToggleTodo = (item: TodoItem) => {
    const isRestoring = item.completed;
    toggleTodo(item.id);
    if (isRestoring) {
      showPopupToast('Task restored', 'restored');
    } else {
      showPopupToast('Task completed');
    }
  };

  const confirmDeleteTodo = () => {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    setRemovingIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
    window.setTimeout(() => {
      deleteTodo(target.id);
      setRemovingIds((prev) => prev.filter((id) => id !== target.id));
      showPopupToast('Task deleted');
    }, EXIT_ANIMATION_MS);
  };

  return (
    <PullToRefresh
      className="mobile-subscreen todo-subscreen"
      ariaLabel="To-do list"
      scrollSelector=".todo-list-scroll"
      disabled={Boolean(pendingDelete)}
      refreshLabel="Refreshing to-dos..."
      onRefresh={async () => {
        await refreshWorkspace();
        showPopupToast('To-dos refreshed');
      }}
    >
      <header className="vivo-header todo-header">
        <div className="vivo-folder-trigger" style={{ cursor: 'default' }}>
          <span className="vivo-dark-badge todo-badge-anim" aria-hidden="true">
            <CircleCheck size={20} color="#f5cc53" fill="#f5cc53" stroke="#2b2d34" />
          </span>
          <span className="vivo-header-meta">
            <span className="vivo-folder-title">To-do</span>
            <span className="vivo-folder-count todo-count-anim">
              {activeTodos.length} {activeTodos.length === 1 ? 'to-do' : 'to-dos'}
            </span>
          </span>
        </div>

        <div className="vivo-header-actions">
          <button
            type="button"
            className={`vivo-icon-btn ${searchOpen ? 'active' : ''}`}
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setSortMenuOpen(false);
              if (searchOpen) setQuery('');
            }}
            aria-label="Search to-dos"
            title="Search"
          >
            {searchOpen ? <X size={20} /> : <Search size={21} />}
          </button>

          <div className="todo-sort-anchor" ref={sortAnchorRef}>
            <button
              type="button"
              className={`vivo-icon-btn ${sortMenuOpen ? 'active' : ''}`}
              onClick={() => setSortMenuOpen((prev) => !prev)}
              aria-label="Sort to-dos"
              aria-haspopup="menu"
              aria-expanded={sortMenuOpen}
              title="Sort"
            >
              <ListFilter size={21} />
            </button>

            {sortMenuOpen && (
              <div className="todo-sort-popover" role="menu" aria-label="Sort options">
                <div className="todo-popover-label">Sort by</div>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={sortMode === 'recent'}
                  className={`todo-sort-option ${sortMode === 'recent' ? 'active' : ''}`}
                  onClick={() => selectSort('recent')}
                >
                  <span>Most recent</span>
                  {sortMode === 'recent' && <Check size={14} strokeWidth={2.5} />}
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={sortMode === 'alpha'}
                  className={`todo-sort-option ${sortMode === 'alpha' ? 'active' : ''}`}
                  onClick={() => selectSort('alpha')}
                >
                  <span>Alphabetical (A–Z)</span>
                  {sortMode === 'alpha' && <Check size={14} strokeWidth={2.5} />}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className={`vivo-search-collapse ${searchOpen ? 'open' : ''}`}>
        <div className="vivo-search-collapse-inner">
          <div className="list-search-box">
            <Search size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <input
              className="list-search-input"
              placeholder="Search to-dos..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="todo-list-scroll">
        {activeTodos.map((item, idx) => {
          const isRemoving = removingIds.includes(item.id);
          const isOverdue = Boolean(
            item.overdue || (!item.completed && typeof item.dueAt === 'number' && item.dueAt < Date.now()),
          );
          return (
            <div
              key={item.id}
              className={`todo-pastel-card todo-card-anim tone-${item.color ?? 'blue'} ${isRemoving ? 'removing' : ''}`}
              style={{ '--todo-i': Math.min(idx, 8) } as CSSProperties}
            >
              <button
                type="button"
                className="todo-check-btn"
                onClick={() => handleToggleTodo(item)}
                aria-label={`Complete ${item.text}`}
              >
                <Circle size={21} strokeWidth={2} className="todo-ring-icon" />
                <span className="todo-card-content">
                  <span className="todo-card-title">{renderHighlightedText(item.text, query)}</span>
                  {item.dueLabel && (
                    <span className={`todo-card-due ${isOverdue ? 'overdue' : ''}`}>
                      {typeof item.dueAt === 'number' && (
                        <BellRing size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} aria-hidden="true" />
                      )}
                      {item.dueLabel}
                    </span>
                  )}
                </span>
              </button>

              <button
                type="button"
                className="todo-delete-btn"
                onClick={() => setPendingDelete(item)}
                aria-label={`Delete ${item.text}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}

        {completedTodos.length > 0 && activeTodos.length > 0 && (
          <div className="todo-section-gap" />
        )}

        {completedTodos.map((item, idx) => {
          const isRemoving = removingIds.includes(item.id);
          return (
            <div
              key={item.id}
              className={`todo-completed-card todo-card-anim ${isRemoving ? 'removing' : ''}`}
              style={{ '--todo-i': Math.min(activeTodos.length + idx, 10) } as CSSProperties}
            >
              <button
                type="button"
                className="todo-check-btn"
                onClick={() => handleToggleTodo(item)}
                aria-label={`Mark ${item.text} incomplete`}
              >
                <span className="todo-done-badge todo-done-pop">
                  <Check size={12} strokeWidth={3} />
                </span>
                <span className="todo-card-content">
                  <span className="todo-card-title done">{renderHighlightedText(item.text, query)}</span>
                  {item.dueLabel && (
                    <span className="todo-card-due done">{item.dueLabel}</span>
                  )}
                </span>
              </button>

              <button
                type="button"
                className="todo-delete-btn"
                onClick={() => setPendingDelete(item)}
                aria-label={`Delete ${item.text}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}

        {activeTodos.length === 0 && completedTodos.length === 0 && (
          <div className="empty-folder-box todo-empty-anim">
            <p>All caught up! Tap + to add a to-do.</p>
          </div>
        )}
      </div>

      {popupToast && (
        <div
          key={popupToast.id}
          className={`todo-floating-toast ${popupToast.tone === 'restored' ? 'tone-restored' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span
            className={`todo-toast-dot ${popupToast.tone === 'restored' ? 'restored' : ''}`}
            aria-hidden="true"
          />
          <span>{popupToast.text}</span>
        </div>
      )}

      {pendingDelete && (
        <div
          className="todo-confirm-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPendingDelete(null);
          }}
        >
          <div
            className="todo-confirm-card"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="todo-delete-title"
            aria-describedby="todo-delete-desc"
          >
            <div className="todo-confirm-icon" aria-hidden="true">
              <Trash2 size={18} />
            </div>
            <h2 id="todo-delete-title" className="todo-confirm-title">
              Delete to-do?
            </h2>
            <p id="todo-delete-desc" className="todo-confirm-desc">
              &ldquo;{pendingDelete.text}&rdquo; will be removed from your list.
            </p>
            <div className="todo-confirm-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPendingDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="todo-confirm-delete-btn"
                onClick={confirmDeleteTodo}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        className={`mobile-fab todo-fab-anim ${pendingDelete ? 'fab-hidden' : ''}`}
        onClick={() => setModal('new-todo')}
        aria-label="Add task"
        title="Add To-do"
      >
        <Plus size={26} strokeWidth={2.4} />
      </button>
    </PullToRefresh>
  );
}
