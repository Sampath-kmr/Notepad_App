import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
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
    fireEvent.click(screen.getByLabelText('Add task'));
    const todoInput = screen.getByPlaceholderText(/What needs to be done/i);
    fireEvent.change(todoInput, { target: { value: 'Ship APK' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add To-do' }));
    expect(screen.getByText('Ship APK')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    expect(screen.getByRole('heading', { name: 'Comeon' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Me' })).toBeNull();
    expect(screen.getByText('Offline SQLite')).toBeTruthy();
    expect(screen.getByText('Thank you for using this app')).toBeTruthy();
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
    fireEvent.click(screen.getByRole('button', { name: 'Me' }));

    const loader = screen.getByRole('status', { name: 'NotePad loading' });
    expect(loader).toBeTruthy();
    expect(within(loader).getByText('NotePad')).toBeTruthy();
    expect(within(loader).getByText('Loading...')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    vi.useRealTimers();

    expect(screen.queryByRole('status', { name: 'NotePad loading' })).toBeNull();
  });

  it('renames the profile name from the borderless edit dropdown popup', async () => {
    render(
      <NotepadProvider>
        <TestShell />
      </NotepadProvider>,
    );
    await screen.findByLabelText('Open Notes Folders');

    fireEvent.click(screen.getByRole('button', { name: 'Me' }));
    expect(screen.getByRole('heading', { name: 'Comeon' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit profile name' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename profile' });
    const input = within(dialog).getByLabelText('Profile name');
    fireEvent.change(input, { target: { value: 'Sampath' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('heading', { name: 'Sampath' })).toBeTruthy();
    expect(screen.queryByRole('dialog', { name: 'Rename profile' })).toBeNull();
  });
});
