import { useEffect, useState } from 'react';

type LaunchPhase = 'showing' | 'leaving' | 'done';

export interface AppLaunchLoaderProps {
  holdMs?: number;
  fadeMs?: number;
  onFinish?: () => void;
}

export function AppLaunchLoader({ holdMs = 950, fadeMs = 340, onFinish }: AppLaunchLoaderProps) {
  const [phase, setPhase] = useState<LaunchPhase>('showing');

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setPhase('leaving'), holdMs);
    const doneTimer = window.setTimeout(() => {
      setPhase('done');
      onFinish?.();
    }, holdMs + fadeMs);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [holdMs, fadeMs, onFinish]);

  if (phase === 'done') return null;

  return (
    <div
      className={`launch-splash ${phase === 'leaving' ? 'is-leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Notes loading"
    >
      <div className="launch-glow" aria-hidden="true" />

      <div className="launch-center">
        <div className="launch-emblem" aria-hidden="true">
          <span className="launch-sheet-back" />
          <span className="launch-sheet-front">
            <span className="launch-sheet-header" />
            <span className="launch-line launch-line-1" />
            <span className="launch-line launch-line-2" />
            <span className="launch-line launch-line-3" />
          </span>
        </div>

        <div className="launch-brand-wrap">
          <h1 className="launch-title">Notes</h1>
          <p className="launch-subtitle">Private · Offline · Ready</p>
        </div>

        <div className="launch-loader" aria-hidden="true">
          <div className="launch-dots">
            <span className="launch-dot launch-dot-1" />
            <span className="launch-dot launch-dot-2" />
            <span className="launch-dot launch-dot-3" />
          </div>
          <div className="launch-progress-track">
            <span className="launch-progress-fill" />
          </div>
        </div>
      </div>
    </div>
  );
}
