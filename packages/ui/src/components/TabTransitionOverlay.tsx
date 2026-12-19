import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, FileText, Loader2, User } from 'lucide-react';
import type { MobileScreenRoute } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';

type TransitionPhase = 'idle' | 'entering' | 'leaving';

const FADE_START_MS = 280;
const FADE_END_MS = 460;

const ROUTE_META: Record<MobileScreenRoute, { label: string }> = {
  notes: { label: 'Notes' },
  todo: { label: 'To-do' },
  me: { label: 'Profile' },
};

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

  const route = state.activeRoute;
  const meta = ROUTE_META[route];

  return (
    <div
      className={`tab-loader-overlay route-${route} ${phase === 'leaving' ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="NotePad loading"
    >
      <div className="tab-loader-card">
        <span className="tab-loader-logo" aria-hidden="true">
          {route === 'todo' ? (
            <CheckCircle2 size={20} strokeWidth={2.2} />
          ) : route === 'me' ? (
            <User size={20} strokeWidth={2.2} />
          ) : (
            <FileText size={20} strokeWidth={2.2} />
          )}
        </span>
        <div className="tab-loader-text">
          <div className="tab-loader-head">
            <span className="tab-loader-brand">NotePad</span>
            <span className="tab-loader-route-pill">{meta.label}</span>
          </div>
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
