import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_UPDATES, CURRENT_APP_VERSION } from '@notepad/shared';
import {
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
  useNotepad,
} from '../src/index';

function TestShell() {
  const { state } = useNotepad();
  return (
    <div className="studio-shell">
      <MobileFoldersDrawer />
      <TitleBar />
      <MenuBar />
      <div className="workspace-body">
        <DocumentsSidebar />
        {state.activeRoute === 'todo' ? (
          <MobileTodoView />
        ) : state.activeRoute === 'me' ? (
          <MobileMeView />
        ) : (
          <>
            <MobileNotesList />
            <EditorCanvas />
          </>
        )}
        <TabTransitionOverlay />
      </div>
      <StatusBar />
      <MobileNavigation />
      <Modals />
    </div>
  );
}

describe('@notepad/ui components', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Image 1 Notes home, 3-tab bottom bar (Notes, To-do, Me), and pastel cards', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    expect(await screen.findByLabelText('Open Notes Folders')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'To-do' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Me' })).toBeTruthy();
  });

  it('creates a tab, toggles theme, and switches to To-do and Me tabs', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByRole('tab', { name: /Welcome\.txt/i });

    fireEvent.click(screen.getByLabelText('New Tab'));
    expect(screen.getByRole('tab', { name: /Untitled\.txt/i })).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Change note folder'));
    expect(screen.getByRole('dialog', { name: /Move to Folder/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));

    fireEvent.click(screen.getByLabelText('Back to notes'));
    fireEvent.click(screen.getByRole('button', { name: 'To-do' }));
    const addTaskButton = screen.getByLabelText('Add task');
    expect(addTaskButton.className).toContain('todo-fab-anim');
    fireEvent.click(addTaskButton);
    const todoInput = screen.getByPlaceholderText(/What needs to be done/i);
    fireEvent.change(todoInput, { target: { value: 'Ship APK' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add To-do' }));
    expect(screen.getByText('Ship APK')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    expect(screen.getByRole('heading', { name: 'Comeon' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Me' })).toBeNull();
    expect(screen.queryByText('Offline SQLite')).toBeNull();
    expect(screen.queryByRole('button', { name: /Update to version/i })).toBeNull();
    expect(screen.getByText('Thank you for using this app')).toBeTruthy();
    expect(screen.getByText(`Version ${CURRENT_APP_VERSION}`)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Obsidian Dark/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('obsidian-dark');
  });

  it('opens the mobile Folders Drawer via All trigger and creates a new folder via popup', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    fireEvent.click(screen.getByLabelText('Open Notes Folders'));
    expect(screen.getByText('My folders')).toBeTruthy();
    expect(screen.getAllByText('Uncategorized').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Countries')).toBeTruthy();
    expect(screen.getByText('there is no more to scroll to down')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Create new folder'));
    const input = screen.getByPlaceholderText(/Enter folder name/i);
    fireEvent.change(input, { target: { value: 'Work' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Folder' }));

    expect(screen.getByText('Work')).toBeTruthy();
  });

  it('selects a note on long-press, shows Delete icon, and deletes selected note', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    vi.useFakeTimers();
    const notesList = screen.getByLabelText('Notes list');
    const card = within(notesList).getByRole('button', { name: /PASSPORT/i });
    fireEvent.pointerDown(card, { button: 0, pointerType: 'touch', clientX: 50, clientY: 50 });
    act(() => {
      vi.advanceTimersByTime(450);
    });
    fireEvent.pointerUp(card);

    expect(screen.getByText('1 selected')).toBeTruthy();
    const deleteBtn = screen.getByLabelText('Delete selected');
    expect(deleteBtn).toBeTruthy();

    fireEvent.click(deleteBtn);
    act(() => {
      vi.advanceTimersByTime(260);
    });
    vi.useRealTimers();

    expect(within(notesList).queryByRole('button', { name: /PASSPORT/i })).toBeNull();
  });

  it('displays NotePad loading state when switching mobile tabs', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'To-do' }));
    const todoLoader = screen.getByRole('status', { name: 'NotePad loading' });
    expect(todoLoader.className).toContain('route-todo');
    expect(within(todoLoader).getByText('To-do')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Me' }));

    const loader = screen.getByRole('status', { name: 'NotePad loading' });
    expect(loader).toBeTruthy();
    expect(loader.className).toContain('route-me');
    expect(within(loader).getByText('NotePad')).toBeTruthy();
    expect(within(loader).getByText('Profile')).toBeTruthy();
    expect(within(loader).getByText('Loading...')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    vi.useRealTimers();

    expect(screen.queryByRole('status', { name: 'NotePad loading' })).toBeNull();
  });

  it('renames the profile name, restores focus, traps Tab focus, and keeps sheet open on storage error', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    expect(screen.getByRole('heading', { name: 'Comeon' })).toBeTruthy();

    const editBtn = screen.getByRole('button', { name: 'Edit profile name' });
    fireEvent.click(editBtn);
    const dialog = screen.getByRole('dialog', { name: 'Rename profile' });
    const closeBtn = within(dialog).getByRole('button', { name: 'Close rename popup' });
    const saveBtn = within(dialog).getByRole('button', { name: 'Save' });

    // Focus containment inside dialog
    saveBtn.focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(saveBtn);

    // Storage error keeps sheet open and preserves original name
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceededError');
    });
    const input = within(dialog).getByLabelText('Profile name');
    fireEvent.change(input, { target: { value: 'Sampath' } });
    fireEvent.click(saveBtn);
    expect(screen.getByRole('dialog', { name: 'Rename profile' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Comeon' })).toBeTruthy();
    setItemSpy.mockRestore();

    // Successful save renames and restores focus to edit button
    fireEvent.click(saveBtn);
    expect(screen.getByRole('heading', { name: 'Sampath' })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Rename profile' })).toBeNull();
    expect(document.activeElement).toBe(editBtn);
  });

  it('opens To-do sort popover and delete confirmation popup with toast feedback', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    fireEvent.click(screen.getByRole('button', { name: 'To-do' }));
    const todoSection = screen.getByLabelText('To-do list');

    // Sort popover popup
    fireEvent.click(screen.getByLabelText('Sort to-dos'));
    expect(screen.getByRole('menu', { name: 'Sort options' })).toBeTruthy();
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Alphabetical/i }));
    expect(screen.queryByRole('menu', { name: 'Sort options' })).toBeNull();
    expect(within(todoSection).getByRole('status').textContent).toContain('Sorted: A–Z');

    // Delete confirmation popup — cancel first
    const deleteTrigger = screen.getByLabelText('Delete Review mobile Notes UI layout');
    fireEvent.click(deleteTrigger);
    expect(screen.getByRole('alertdialog', { name: /Delete to-do\?/i })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByText('Review mobile Notes UI layout')).toBeTruthy();

    // Confirm delete triggers animated removal and toast
    vi.useFakeTimers();
    fireEvent.click(deleteTrigger);
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    act(() => {
      vi.advanceTimersByTime(260);
    });
    vi.useRealTimers();

    expect(screen.queryByText('Review mobile Notes UI layout')).toBeNull();
    expect(within(todoSection).getByRole('status').textContent).toContain('Task deleted');

    // Restore a completed task — only the bottom toast is marked red; card content stays unchanged
    fireEvent.click(screen.getByLabelText('Mark Setup SQLite offline database incomplete'));
    const restoredToast = within(todoSection).getByRole('status');
    expect(restoredToast.textContent).toContain('Task restored');
    expect(restoredToast.className).toContain('tone-restored');
    expect(within(todoSection).getByText('Setup SQLite offline database').className).not.toContain('restored');
    expect(within(todoSection).queryByText('Restored')).toBeNull();
  });

  it('shows date above note name, removes arrow indicator, and pins any note to the top', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    const notesList = screen.getByLabelText('Notes list');
    const pinButtons = within(notesList).getAllByRole('button', { name: /^(Pin|Unpin) note$/ });
    expect(pinButtons.length).toBeGreaterThanOrEqual(5);

    const welcomeCard = within(notesList).getByRole('button', { name: /Welcome\.txt/i });
    const datePill = welcomeCard.querySelector('.pastel-date-pill');
    const titleEl = welcomeCard.querySelector('.pastel-card-title');
    expect(datePill && titleEl).toBeTruthy();
    expect(
      datePill!.compareDocumentPosition(titleEl!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const welcomePinBtn = within(welcomeCard).getByRole('button', { name: 'Unpin note' });
    fireEvent.click(welcomePinBtn);
    const unpinnedBtn = within(welcomeCard).getByRole('button', { name: 'Pin note' });
    expect(unpinnedBtn.className).not.toContain('pinned');
    expect(unpinnedBtn.getAttribute('aria-pressed')).toBe('false');
    expect(welcomeCard.className).not.toContain('is-pinned');
    expect(welcomeCard.querySelector('.pastel-pin-tag')).toBeNull();

    // Re-pinning keeps us on the list and pins Welcome.txt to the top
    fireEvent.click(unpinnedBtn);
    const cardsAfter = notesList.querySelectorAll('.pastel-note-card');
    expect(cardsAfter[0].textContent).toContain('Welcome.txt');
    const repinnedBtn = within(cardsAfter[0] as HTMLElement).getByRole('button', { name: 'Unpin note' });
    expect(repinnedBtn.className).toContain('pinned');
    expect(cardsAfter[0].className).toContain('is-pinned');
  });

  it('triggers whole-screen circular pull-to-refresh on long downward swipe across Notes, To-do, and Me', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    const swipeDown = (container: Element, distancePx: number) => {
      fireEvent.touchStart(container, { touches: [{ clientX: 120, clientY: 20 }] });
      fireEvent.touchMove(container, { touches: [{ clientX: 120, clientY: 20 + distancePx }] });
      fireEvent.touchEnd(container);
    };

    // Notes: short swipe does not trigger refresh; long swipe on whole screen shows circular refresh arrow
    const notesSection = screen.getByLabelText('Notes list');
    swipeDown(notesSection, 60);
    expect(screen.queryByRole('status', { name: 'Refreshing notes...' })).toBeNull();

    vi.useFakeTimers();
    swipeDown(notesSection, 220);
    expect(screen.getByRole('status', { name: 'Refreshing notes...' })).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(560);
    });
    vi.useRealTimers();
    expect(screen.queryByRole('status', { name: 'Refreshing notes...' })).toBeNull();

    // To-do: long swipe triggers circular refresh arrow
    fireEvent.click(screen.getByRole('button', { name: 'To-do' }));
    const todoSection = screen.getByLabelText('To-do list');
    vi.useFakeTimers();
    swipeDown(todoSection, 220);
    expect(screen.getByRole('status', { name: 'Refreshing to-dos...' })).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(560);
    });
    vi.useRealTimers();
    expect(screen.queryByRole('status', { name: 'Refreshing to-dos...' })).toBeNull();

    // Me: long swipe triggers circular refresh arrow
    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    const meSection = screen.getByLabelText('Me and Preferences');
    vi.useFakeTimers();
    swipeDown(meSection, 220);
    expect(screen.getByRole('status', { name: 'Refreshing profile...' })).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(560);
    });
    vi.useRealTimers();
    expect(screen.queryByRole('status', { name: 'Refreshing profile...' })).toBeNull();
  });

  it('replaces Notes sort bars with Notification bell showing Version 1.1 updates', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    expect(screen.queryByLabelText('Sort notes')).toBeNull();
    const bell = screen.getByRole('button', { name: /Notifications/i });
    expect(bell.querySelector('.notif-badge-dot')).toBeTruthy();

    fireEvent.click(bell);
    const dialog = screen.getByRole('dialog', { name: 'App updates' });
    expect(within(dialog).getByText(`v${CURRENT_APP_VERSION}`)).toBeTruthy();
    expect(within(dialog).getByText(APP_UPDATES[0].title)).toBeTruthy();
    expect(within(dialog).getAllByText("What's new").length).toBeGreaterThan(0);
    expect(bell.querySelector('.notif-badge-dot')).toBeNull();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close notifications' }));
    expect(screen.queryByRole('dialog', { name: 'App updates' })).toBeNull();

    // Re-mounting after reading keeps the red dot removed for the seen version
    cleanup();
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');
    const bellAfterReload = screen.getByRole('button', { name: /Notifications/i });
    expect(bellAfterReload.querySelector('.notif-badge-dot')).toBeNull();
  });

  it('shows Android APK update popup only when ready, opens download URL, and persists dismissal', async () => {
    const openExternalUrl = vi.fn();
    const mockPlatform = {
      isNativeAndroid: () => true,
      shareDocument: vi.fn().mockResolvedValue(true),
      registerBackButton: () => () => {},
      checkForApkUpdate: vi.fn().mockResolvedValue({
        version: '1.5',
        downloadUrl: 'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.5/NotePad-Studio.apk',
        releaseUrl: 'https://github.com/Sampath-kmr/Notepad_App/releases/tag/v1.5',
        notes: ['Smoother To-do button animation', 'Blue Profile footer text'],
      }),
      openExternalUrl,
    };

    const { rerender } = render(
      <NotepadProvider nativePlatformOverride={mockPlatform}>
        <TestShell />
        <ApkUpdatePopup ready={false} />
      </NotepadProvider>,
    );

    await screen.findByLabelText('Open Notes Folders');
    expect(screen.queryByRole('dialog', { name: 'New APK Update Available' })).toBeNull();

    rerender(
      <NotepadProvider nativePlatformOverride={mockPlatform}>
        <TestShell />
        <ApkUpdatePopup ready={true} />
      </NotepadProvider>,
    );

    const dialog = await screen.findByRole('dialog', { name: 'New APK Update Available' });
    expect(within(dialog).getByText('v1.5')).toBeTruthy();
    expect(within(dialog).getByText('Smoother To-do button animation')).toBeTruthy();

    // Test in-app download progress and native installer trigger without browser fallback
    let resolveInstall!: (started: boolean) => void;
    const downloadAndInstallApk = vi.fn(
      (_url: string, onProgress?: (ev: { progress: number | null; status: 'downloading' | 'installing' }) => void) =>
        new Promise<boolean>((resolve) => {
          onProgress?.({ progress: 45, status: 'downloading' });
          resolveInstall = resolve;
        }),
    );
    cleanup();
    render(
      <NotepadProvider
        nativePlatformOverride={{
          ...mockPlatform,
          downloadAndInstallApk,
        }}
      >
        <TestShell />
        <ApkUpdatePopup ready={true} />
      </NotepadProvider>,
    );
    const inAppDialog = await screen.findByRole('dialog', { name: 'New APK Update Available' });
    fireEvent.click(within(inAppDialog).getByRole('button', { name: 'Update Now' }));
    expect(downloadAndInstallApk).toHaveBeenCalledWith(
      'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.5/NotePad-Studio.apk',
      expect.any(Function),
    );
    expect(within(inAppDialog).getByText('Downloading update in background... 45%')).toBeTruthy();
    expect(within(inAppDialog).getByRole('progressbar')).toBeTruthy();
    expect(openExternalUrl).not.toHaveBeenCalled();

    await act(async () => {
      resolveInstall(true);
      await Promise.resolve();
    });
    expect(screen.queryByRole('dialog', { name: 'New APK Update Available' })).toBeNull();

    // Test fallback to browser download URL if native installer fails/is unavailable
    cleanup();
    render(
      <NotepadProvider nativePlatformOverride={mockPlatform}>
        <TestShell />
        <ApkUpdatePopup ready={true} />
      </NotepadProvider>,
    );
    const fallbackDialog = await screen.findByRole('dialog', { name: 'New APK Update Available' });
    fireEvent.click(within(fallbackDialog).getByRole('button', { name: 'Update Now' }));
    expect(openExternalUrl).toHaveBeenCalledWith(
      'https://github.com/Sampath-kmr/Notepad_App/releases/download/v1.5/NotePad-Studio.apk',
    );
    expect(screen.queryByRole('dialog', { name: 'New APK Update Available' })).toBeNull();

    // Test "Later" remembers dismissed version across remounts
    cleanup();
    vi.useFakeTimers();
    render(
      <NotepadProvider nativePlatformOverride={mockPlatform}>
        <TestShell />
        <ApkUpdatePopup ready={true} />
      </NotepadProvider>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const dialogAgain = screen.getByRole('dialog', { name: 'New APK Update Available' });
    fireEvent.click(within(dialogAgain).getByRole('button', { name: 'Later' }));
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    vi.useRealTimers();
    expect(window.localStorage.getItem('notepad_dismissed_apk_version')).toBe('1.5');

    // Top-right Update button remains visible in Me until user updates, and re-opens the popup
    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    const meUpdateBtn = screen.getByRole('button', { name: 'Update to version 1.5' });
    expect(meUpdateBtn).toBeTruthy();
    fireEvent.click(meUpdateBtn);
    expect(screen.getByRole('dialog', { name: 'New APK Update Available' })).toBeTruthy();

    cleanup();
    render(
      <NotepadProvider nativePlatformOverride={mockPlatform}>
        <TestShell />
        <ApkUpdatePopup ready={true} />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');
    expect(screen.queryByRole('dialog', { name: 'New APK Update Available' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    expect(screen.getByRole('button', { name: 'Update to version 1.5' })).toBeTruthy();
  });
});
