import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Sparkles, X } from 'lucide-react';
import { CURRENT_APP_VERSION } from '@notepad/shared';
import { useNotepad } from '../NotepadProvider';

const EXIT_ANIM_MS = 220;

export interface ApkUpdatePopupProps {
  ready?: boolean;
}

export function ApkUpdatePopup({ ready = true }: ApkUpdatePopupProps) {
  const {
    state,
    apkUpdate,
    apkUpdateManual,
    dismissApkUpdate,
    downloadApkUpdate,
    registerOverlayBackHandler,
  } = useNotepad();
  const [leaving, setLeaving] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  const visible =
    (ready || apkUpdateManual) &&
    apkUpdate !== null &&
    state.activeModal === 'none' &&
    !state.isDrawerOpen &&
    !state.isZenMode;

  useEffect(() => {
    setLeaving(false);
  }, [apkUpdate?.version]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  const triggerDismiss = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    exitTimerRef.current = window.setTimeout(() => {
      setLeaving(false);
      dismissApkUpdate();
    }, EXIT_ANIM_MS);
  }, [dismissApkUpdate, leaving]);

  useEffect(() => {
    if (!visible) return;
    const unregisterBack = registerOverlayBackHandler(() => {
      triggerDismiss();
      return true;
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        triggerDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unregisterBack();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [registerOverlayBackHandler, triggerDismiss, visible]);

  if (!visible || !apkUpdate) return null;

  return (
    <div
      className={`apk-update-backdrop ${leaving ? 'is-leaving' : ''}`}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) triggerDismiss();
      }}
    >
      <div
        className={`apk-update-card ${leaving ? 'is-leaving' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="apk-update-title"
      >
        <div className="apk-update-head">
          <div className="apk-update-badge-wrap">
            <span className="apk-update-icon" aria-hidden="true">
              <Sparkles size={16} strokeWidth={2.2} />
            </span>
            <div>
              <h2 id="apk-update-title" className="apk-update-title">
                New APK Update Available
              </h2>
              <div className="apk-update-versions">
                <span>v{CURRENT_APP_VERSION}</span>
                <span aria-hidden="true">→</span>
                <span className="apk-update-new-pill">v{apkUpdate.version}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="apk-update-close"
            onClick={triggerDismiss}
            aria-label="Dismiss update popup"
          >
            <X size={15} />
          </button>
        </div>

        <div className="apk-update-body">
          <p className="apk-update-label">What&apos;s new</p>
          <ul className="apk-update-list">
            {apkUpdate.notes.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>

        <div className="apk-update-actions">
          <button
            type="button"
            className="btn-secondary apk-update-later-btn"
            onClick={triggerDismiss}
          >
            Later
          </button>
          <button
            type="button"
            className="btn-primary apk-update-download-btn"
            onClick={downloadApkUpdate}
          >
            <Download size={15} strokeWidth={2.3} />
            <span>Download APK</span>
          </button>
        </div>
      </div>
    </div>
  );
}
