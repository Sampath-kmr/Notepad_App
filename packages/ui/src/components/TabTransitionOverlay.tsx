import { useEffect, useRef, useState } from 'react';
import { FileText, Loader2 } from 'lucide-react';
import { useNotepad } from '../NotepadProvider';

type TransitionPhase = 'idle' | 'entering' | 'leaving';

const FADE_START_MS = 280;
const FADE_END_MS = 460;

export function TabTransitionOverlay() {
  const { state } = useNotepad();
  const prevRouteRef = useRef(state.activeRoute);
  const [phase, setPhase] = useState<TransitionPhase>('idle');

  useEffect(() => {
    if (state.activeRoute === prevRouteRef.current) return;
    prevRouteRef.current = state.activeRoute;

    setPhase('entering');
    const leaveTimer = window.setTimeout(() => setPhase('leaving'), FADE_START_MS);
    const doneTimer = window.setTimeout(() => setPhase('idle'), FADE_END_MS);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [state.activeRoute]);

  if (phase === 'idle') return null;

  return (
    <div
      className={`tab-loader-overlay ${phase === 'leaving' ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="NotePad loading"
    >
      <div className="tab-loader-card">
        <span className="tab-loader-logo" aria-hidden="true">
          <FileText size={20} strokeWidth={2.2} />
        </span>
        <div className="tab-loader-text">
          <span className="tab-loader-brand">NotePad</span>
          <span className="tab-loader-status">
            <Loader2 size={12} className="tab-loader-spinner" aria-hidden="true" />
            <span>Loading...</span>
          </span>
        </div>
        <span className="tab-loader-track" aria-hidden="true">
          <span className="tab-loader-fill" />
        </span>
      </div>
    </div>
  );
}
