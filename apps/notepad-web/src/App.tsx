import { useCallback, useEffect, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import {
  AppLaunchLoader,
  ApkUpdatePopup,
  DocumentsSidebar,
  EditorCanvas,
  MenuBar,
  MobileFoldersDrawer,
  MobileMeView,
  MobileNavigation,
  MobileNotesList,
  MobileTodoView,
  Modals,
  NotepadProvider,
  StatusBar,
  TabTransitionOverlay,
  TitleBar,
  WelcomeSlidePopup,
  useNotepad,
} from '@notepad/ui';

function StudioShell() {
  const { state, setDrawerOpen, toggleZenMode } = useNotepad();
  const [welcomeVisible, setWelcomeVisible] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);

  const handleLaunchFinish = useCallback(() => {
    setWelcomeVisible(true);
  }, []);

  const handleWelcomeDismiss = useCallback(() => {
    setWelcomeVisible(false);
    setWelcomeDismissed(true);
  }, []);

  // Keep bottom formatting dock anchored cleanly above mobile soft keyboard
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const syncViewportHeight = () => {
      document.documentElement.style.setProperty('--app-height', `${vv.height}px`);
    };
    syncViewportHeight();
    vv.addEventListener('resize', syncViewportHeight);
    vv.addEventListener('scroll', syncViewportHeight);
    return () => {
      vv.removeEventListener('resize', syncViewportHeight);
      vv.removeEventListener('scroll', syncViewportHeight);
      document.documentElement.style.removeProperty('--app-height');
    };
  }, []);

  return (
    <div className={`studio-shell ${state.isDrawerOpen ? 'drawer-is-open' : ''}`}>
      {/* Mobile Notes Folder Drawer */}
      <MobileFoldersDrawer />

      {/* Main Content Stage */}
      <div
        className={`studio-stage ${state.isDrawerOpen ? 'drawer-peek' : ''}`}
        onClick={() => {
          if (state.isDrawerOpen) setDrawerOpen(false);
        }}
      >
        {!state.isZenMode && <TitleBar />}
        {!state.isZenMode && <MenuBar />}

        {state.isZenMode && (
          <button
            type="button"
            className="zen-exit-pill"
            onClick={toggleZenMode}
            title="Exit Zen Mode (F11 / Esc)"
          >
            <Minimize2 size={13} /> Exit Zen Mode
          </button>
        )}

        <div className="workspace-body">
          <DocumentsSidebar />

          {state.activeRoute === 'todo' ? (
            <MobileTodoView />
          ) : state.activeRoute === 'me' ? (
            <MobileMeView />
          ) : (
            <div className={`mobile-panel-viewport panel-${state.mobilePanel}`}>
              <div className="mobile-panel-list-layer">
                <MobileNotesList />
              </div>
              <div className="mobile-panel-editor-layer">
                <EditorCanvas />
              </div>
            </div>
          )}

          <TabTransitionOverlay />
        </div>

        <StatusBar />
        <MobileNavigation />
      </div>

      <Modals />
      <AppLaunchLoader onFinish={handleLaunchFinish} />
      <WelcomeSlidePopup visible={welcomeVisible} durationMs={3000} onDismiss={handleWelcomeDismiss} />
      <ApkUpdatePopup ready={welcomeDismissed} />
    </div>
  );
}

export function App() {
  return (
    <NotepadProvider>
      <StudioShell />
    </NotepadProvider>
  );
}

export default App;
