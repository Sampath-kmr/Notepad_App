import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Loader2, Sparkles, X } from 'lucide-react';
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
    apkDownloadState,
    dismissApkUpdate,
    downloadApkUpdate,
    registerOverlayBackHandler,
  } = useNotepad();
  const [leaving, setLeaving] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  const isBusy = apkDownloadState.status !== 'idle';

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
    if (leaving || isBusy) return;
    setLeaving(true);
    exitTimerRef.current = window.setTimeout(() => {
      setLeaving(false);
      dismissApkUpdate();
    }, EXIT_ANIM_MS);
  }, [dismissApkUpdate, isBusy, leaving]);

  useEffect(() => {
    if (!visible) return;
    const unregisterBack = registerOverlayBackHandler(() => {
      if (isBusy) return true;
      triggerDismiss();
      return true;
    });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        triggerDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unregisterBack();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isBusy, registerOverlayBackHandler, triggerDismiss, visible]);

  if (!visible || !apkUpdate) return null;

  const progressPct =
    apkDownloadState.status === 'downloading'
      ? apkDownloadState.progress
      : apkDownloadState.status === 'installing'
        ? 100
        : null;

  const statusText =
    apkDownloadState.status === 'installing'
      ? 'Opening Android installer...'
      : apkDownloadState.status === 'downloading'
        ? progressPct !== null
          ? `Downloading update in background... ${progressPct}%`
          : 'Downloading update in background...'
        : null;

  return (
    <div
      className={`apk-update-backdrop ${leaving ? 'is-leaving' : ''}`}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isBusy) triggerDismiss();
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
            disabled={isBusy}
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

        {isBusy && statusText && (
          <div className="apk-update-progress-wrap" aria-live="polite">
            <div className="apk-update-progress-meta">
              <span>{statusText}</span>
            </div>
            <div
              className="apk-update-progress-track"
              role="progressbar"
              aria-label="APK update download progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct ?? undefined}
            >
              <div
                className={`apk-update-progress-fill ${progressPct === null ? 'is-indeterminate' : ''}`}
                style={progressPct !== null ? { width: `${progressPct}%` } : undefined}
              />
            </div>
          </div>
        )}

        <div className="apk-update-actions">
          <button
            type="button"
            className="btn-secondary apk-update-later-btn"
            onClick={triggerDismiss}
            disabled={isBusy}
          >
            Later
          </button>
          <button
            type="button"
            className="btn-primary apk-update-download-btn"
            onClick={downloadApkUpdate}
            disabled={isBusy}
          >
            {isBusy ? (
              <>
                <Loader2 size={15} strokeWidth={2.3} className="apk-update-spin" aria-hidden="true" />
                <span>
                  {apkDownloadState.status === 'installing' ? 'Installing...' : 'Updating...'}
                </span>
              </>
            ) : (
              <>
                <Download size={15} strokeWidth={2.3} aria-hidden="true" />
                <span>Update Now</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
