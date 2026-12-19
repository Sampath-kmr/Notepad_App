import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
});
