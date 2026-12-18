import { describe, expect, it } from 'vitest';
import {
  computeCursorPosition,
  computeDocumentStats,
  createDocumentTab,
  findAllMatches,
  getOffsetForLine,
  isTabDirty,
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
    expect(renderMarkdownToHtml('# Heading')).toContain('<h1>Heading</h1>');
  });
});
