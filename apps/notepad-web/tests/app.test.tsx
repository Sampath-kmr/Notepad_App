import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';

describe('notepad-web app integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('boots onto the Notes list with pastel cards, FAB, and 3-tab bottom navigation', async () => {
    render(<App />);
    expect(await screen.findByLabelText('Open Notes Folders')).toBeTruthy();
    expect(screen.getByLabelText('Create new note')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'To-do' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Me' })).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Create new note'));
    const editor = screen.getByLabelText('Document editor') as HTMLTextAreaElement;
    fireEvent.change(editor, { target: { value: '# Android Ready', selectionStart: 15 } });
    expect(screen.getByText(/3 words/i)).toBeTruthy();
  });

  it('displays the Notes loading splash on app entry and clears it after launch', async () => {
    vi.useFakeTimers();
    render(<App />);

    const splash = screen.getByRole('status', { name: 'Notes loading' });
    expect(splash).toBeTruthy();
    expect(within(splash).getByRole('heading', { name: 'Notes' })).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(1350);
    });
    vi.useRealTimers();

    expect(screen.queryByRole('status', { name: 'Notes loading' })).toBeNull();
  });
});
