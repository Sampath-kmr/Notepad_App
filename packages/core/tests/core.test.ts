import { describe, expect, it } from 'vitest';
import {
  buildSearchSnippet,
  computeCursorPosition,
  computeDocumentStats,
  createDocumentTab,
  createNoteFolder,
  createTodoItem,
  filterDocumentsByFolder,
  findAllMatches,
  getOffsetForLine,
  isTabDirty,
  parseWorkspaceBackup,
  renderMarkdownToHtml,
  replaceAllMatches,
  validateDocument,
} from '../src/index';

describe('@notepad/core', () => {
  it('creates, validates, and tracks dirty status on DocumentTab', () => {
    const doc = createDocumentTab({ id: 'd1', title: 'Notes.txt', content: 'Hello' });
    expect(isTabDirty(doc)).toBe(false);
    expect(validateDocument(doc).valid).toBe(true);
    expect(validateDocument({ id: '', title: '', content: '' }).valid).toBe(false);
  });

  it('computes cursor Ln/Col, offsets, and document statistics', () => {
    const text = 'alpha\nbeta\ngamma';
    expect(computeCursorPosition(text, 7)).toEqual({ line: 2, column: 2 });
    expect(getOffsetForLine(text, 3)).toBe(11);
    expect(computeDocumentStats(text).words).toBe(3);
  });

  it('performs case-sensitive and whole-word find/replace and markdown rendering', () => {
    const matches = findAllMatches('Note note NOTE', 'note', { matchCase: true, wholeWord: true });
    expect(matches).toEqual([{ start: 5, end: 9 }]);

    const replaced = replaceAllMatches('foo bar foo', 'foo', 'baz', {
      matchCase: true,
      wholeWord: true,
    });
    expect(replaced).toEqual({ nextContent: 'baz bar baz', count: 2 });
    const html = renderMarkdownToHtml('# Heading\n- [ ] Task one\n- [x] Done\n~~old~~\n1. Step');
    expect(html).toContain('<h1>Heading</h1>');
    expect(html).toContain('md-check-item open');
    expect(html).toContain('md-check-item done');
    expect(html).toContain('<del>old</del>');
    expect(html).toContain('<ol>');
  });

  it('filters trashed notes, builds search snippets, and validates backups', () => {
    const folder = createNoteFolder({ id: 'f1', name: 'Work' });
    const activeDoc = createDocumentTab({
      id: 'd1',
      title: 'Meeting',
      content: 'Intro line\nSecond line with important keyword inside the middle of the paragraph.',
      folderId: 'f1',
    });
    const trashedDoc = createDocumentTab({
      id: 'd2',
      title: 'Old Draft',
      deletedAt: 123456,
    });

    expect(filterDocumentsByFolder([activeDoc, trashedDoc], 'all', [folder])).toHaveLength(1);
    expect(filterDocumentsByFolder([activeDoc, trashedDoc], 'trash', [folder])).toHaveLength(1);
    expect(buildSearchSnippet(activeDoc.content, 'keyword')).toContain('keyword');

    const backup = parseWorkspaceBackup(
      JSON.stringify({
        tabs: [activeDoc],
        folders: [folder],
        todos: [createTodoItem('Buy milk', 'td1')],
        profileName: 'sam-dev',
      }),
    );
    expect(backup.tabs).toHaveLength(1);
    expect(backup.folders).toHaveLength(1);
    expect(backup.todos).toHaveLength(1);
    expect(backup.profileName).toBe('sam-dev');
    expect(() => parseWorkspaceBackup('not json')).toThrow();
  });
});
