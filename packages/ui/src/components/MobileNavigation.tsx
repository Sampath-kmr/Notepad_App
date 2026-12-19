import { CheckCircle2, FileText, User } from 'lucide-react';
import { useNotepad } from '../NotepadProvider';

export function MobileNavigation() {
  const { state, setRoute, setMobilePanel } = useNotepad();

  // Hide the 3-tab bottom bar when actively editing a note or in Zen mode
  if (state.isZenMode || (state.activeRoute === 'notes' && state.mobilePanel === 'editor')) {
    return null;
  }

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button
        type="button"
        className={`mobile-nav-btn route-notes ${state.activeRoute === 'notes' ? 'active' : ''}`}
        onClick={() => {
          setRoute('notes');
          setMobilePanel('list');
        }}
      >
        <span className="mobile-nav-icon-pill" aria-hidden="true">
          <FileText size={19} />
        </span>
        <span>Notes</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn route-todo ${state.activeRoute === 'todo' ? 'active' : ''}`}
        onClick={() => setRoute('todo')}
      >
        <span className="mobile-nav-icon-pill" aria-hidden="true">
          <CheckCircle2 size={19} />
        </span>
        <span>To-do</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn route-me ${state.activeRoute === 'me' ? 'active' : ''}`}
        onClick={() => setRoute('me')}
      >
        <span className="mobile-nav-icon-pill" aria-hidden="true">
          <User size={19} />
        </span>
        <span>Me</span>
      </button>
    </nav>
  );
}
