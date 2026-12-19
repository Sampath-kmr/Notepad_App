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
        className={`mobile-nav-btn ${state.activeRoute === 'notes' ? 'active' : ''}`}
        onClick={() => {
          setRoute('notes');
          setMobilePanel('list');
        }}
      >
        <FileText size={20} />
        <span>Notes</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn ${state.activeRoute === 'todo' ? 'active' : ''}`}
        onClick={() => setRoute('todo')}
      >
        <CheckCircle2 size={20} />
        <span>To-do</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-btn ${state.activeRoute === 'me' ? 'active' : ''}`}
        onClick={() => setRoute('me')}
      >
        <User size={20} />
        <span>Me</span>
      </button>
    </nav>
  );
}
