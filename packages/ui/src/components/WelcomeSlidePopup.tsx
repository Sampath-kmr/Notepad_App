import { useEffect, useState, type CSSProperties } from 'react';
import { Sparkles } from 'lucide-react';

type BannerPhase = 'hidden' | 'showing' | 'leaving' | 'done';

const LEAVE_ANIM_MS = 380;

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

  useEffect(() => {
    if (!visible) return;
    setName(readWelcomeName());
    setPhase('showing');

    const leaveTimer = window.setTimeout(() => setPhase('leaving'), durationMs);
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
      onDismiss?.();
    }, durationMs + LEAVE_ANIM_MS);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible, durationMs, onDismiss]);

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
          <span className="welcome-toast-title">
            {name ? `Welcome back, ${name}` : 'Welcome back'}
          </span>
          <span className="welcome-toast-sub">Your offline notes are ready</span>
        </div>
        <span className="welcome-toast-timer" aria-hidden="true" />
      </div>
    </div>
  );
}
