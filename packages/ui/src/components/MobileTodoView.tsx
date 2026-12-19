import { useMemo, useState } from 'react';
import {
  Check,
  Circle,
  CircleCheck,
  ListFilter,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNotepad } from '../NotepadProvider';

type TodoSort = 'recent' | 'alpha';

export function MobileTodoView() {
  const { state, toggleTodo, deleteTodo, setModal, showToast } = useNotepad();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sortMode, setSortMode] = useState<TodoSort>('recent');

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

  const cycleSort = () => {
    const next: TodoSort = sortMode === 'recent' ? 'alpha' : 'recent';
    setSortMode(next);
    showToast(next === 'alpha' ? 'Sorted: A–Z' : 'Sorted: Recent');
  };

  return (
    <section className="mobile-subscreen" aria-label="To-do list">
      <header className="vivo-header">
        <div className="vivo-folder-trigger" style={{ cursor: 'default' }}>
          <span className="vivo-dark-badge" aria-hidden="true">
            <CircleCheck size={20} color="#f5cc53" fill="#f5cc53" stroke="#2b2d34" />
          </span>
          <span className="vivo-header-meta">
            <span className="vivo-folder-title">To-do</span>
            <span className="vivo-folder-count">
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
              if (searchOpen) setQuery('');
            }}
            aria-label="Search to-dos"
            title="Search"
          >
            {searchOpen ? <X size={20} /> : <Search size={21} />}
          </button>
          <button
            type="button"
            className="vivo-icon-btn"
            onClick={cycleSort}
            aria-label="Sort to-dos"
            title="Sort"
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
              placeholder="Search to-dos..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="todo-list-scroll">
        {activeTodos.map((item) => (
          <div
            key={item.id}
            className={`todo-pastel-card tone-${item.color ?? 'blue'}`}
          >
            <button
              type="button"
              className="todo-check-btn"
              onClick={() => toggleTodo(item.id)}
              aria-label={`Complete ${item.text}`}
            >
              <Circle size={21} strokeWidth={2} className="todo-ring-icon" />
              <span className="todo-card-content">
                <span className="todo-card-title">{item.text}</span>
                {item.dueLabel && (
                  <span className={`todo-card-due ${item.overdue ? 'overdue' : ''}`}>
                    {item.dueLabel}
                  </span>
                )}
              </span>
            </button>

            <button
              type="button"
              className="todo-delete-btn"
              onClick={() => deleteTodo(item.id)}
              aria-label={`Delete ${item.text}`}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}

        {completedTodos.length > 0 && activeTodos.length > 0 && (
          <div className="todo-section-gap" />
        )}

        {completedTodos.map((item) => (
          <div key={item.id} className="todo-completed-card">
            <button
              type="button"
              className="todo-check-btn"
              onClick={() => toggleTodo(item.id)}
              aria-label={`Mark ${item.text} incomplete`}
            >
              <span className="todo-done-badge">
                <Check size={12} strokeWidth={3} />
              </span>
              <span className="todo-card-content">
                <span className="todo-card-title done">{item.text}</span>
                {item.dueLabel && (
                  <span className="todo-card-due done">{item.dueLabel}</span>
                )}
              </span>
            </button>

            <button
              type="button"
              className="todo-delete-btn"
              onClick={() => deleteTodo(item.id)}
              aria-label={`Delete ${item.text}`}
            >
              <Trash2 size={15} />
            </button>
          </div>
        ))}

        {activeTodos.length === 0 && completedTodos.length === 0 && (
          <div className="empty-folder-box">
            <p>All caught up! Tap + to add a to-do.</p>
          </div>
        )}
      </div>

      <button
        type="button"
        className="mobile-fab"
        onClick={() => setModal('new-todo')}
        aria-label="Add task"
        title="Add To-do"
      >
        <Plus size={26} strokeWidth={2.2} />
      </button>
    </section>
  );
}
