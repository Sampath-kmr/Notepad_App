import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Sparkles, X } from 'lucide-react';

type BannerPhase = 'hidden' | 'showing' | 'leaving' | 'done';

const LEAVE_ANIM_MS = 320;

export interface WelcomeSlidePopupProps {
  visible: boolean;
  durationMs?: number;
  onDismiss?: () => void;
}

function readWelcomeName(): string {
  try {
    const saved = window.localStorage.getItem('notepad_profile_name')?.trim();
    return saved && saved !== 'Comeon' ? saved : '';
  } catch {
    return '';
  }
}

export function WelcomeSlidePopup({
  visible,
  durationMs = 3000,
  onDismiss,
}: WelcomeSlidePopupProps) {
  const [phase, setPhase] = useState<BannerPhase>('hidden');
  const [name, setName] = useState<string>(readWelcomeName);
  const leaveTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (doneTimerRef.current !== null) {
      window.clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
  }, []);

  const dismissNow = useCallback(() => {
    if (phase === 'leaving' || phase === 'done' || phase === 'hidden') return;
    clearTimers();
    setPhase('leaving');
    doneTimerRef.current = window.setTimeout(() => {
      setPhase('done');
      onDismiss?.();
    }, LEAVE_ANIM_MS);
  }, [clearTimers, onDismiss, phase]);

  useEffect(() => {
    if (!visible) return;
    clearTimers();
    setName(readWelcomeName());
    setPhase('showing');

    leaveTimerRef.current = window.setTimeout(() => setPhase('leaving'), durationMs);
    doneTimerRef.current = window.setTimeout(() => {
      setPhase('done');
      onDismiss?.();
    }, durationMs + LEAVE_ANIM_MS);

    return clearTimers;
  }, [clearTimers, visible, durationMs, onDismiss]);

  if (phase === 'hidden' || phase === 'done') return null;

  return (
    <div
      className={`welcome-toast-wrap ${phase === 'leaving' ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Welcome back notification"
    >
      <div
        className="welcome-toast-card"
        style={{ '--welcome-duration': `${durationMs}ms` } as CSSProperties}
      >
        <span className="welcome-toast-icon" aria-hidden="true">
          <Sparkles size={16} strokeWidth={2.2} />
        </span>

        <div className="welcome-toast-copy">
          <div className="welcome-toast-title-row">
            <span className="welcome-toast-title">
              {name ? `Welcome back, ${name}` : 'Welcome back'}
            </span>
            <span className="welcome-toast-ready-pill">
              <span className="welcome-toast-ready-dot" aria-hidden="true" />
              Ready
            </span>
          </div>
          <span className="welcome-toast-sub">Your offline notes are ready</span>
        </div>

        <button
          type="button"
          className="welcome-toast-close"
          onClick={dismissNow}
          aria-label="Dismiss welcome notification"
        >
          <X size={14} strokeWidth={2.2} />
        </button>

        <span className="welcome-toast-timer-track" aria-hidden="true">
          <span className="welcome-toast-timer" />
        </span>
      </div>
    </div>
  );
}
