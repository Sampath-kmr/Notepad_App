import type { LineEnding } from '@notepad/shared';

export interface CursorPosition {
  line: number;
  column: number;
}

export interface DocumentStats {
  lines: number;
  words: number;
  characters: number;
  charactersNoSpaces: number;
  readingMinutes: number;
}

export function computeCursorPosition(content: string, offset: number): CursorPosition {
  const clamped = Math.max(0, Math.min(offset, content.length));
  const before = content.slice(0, clamped);
  const lastNewline = before.lastIndexOf('\n');

  let line = 1;
  for (let i = 0; i < before.length; i++) {
    if (before.charCodeAt(i) === 10) {
      line++;
    }
  }

  const column = lastNewline === -1 ? clamped + 1 : clamped - lastNewline;
  return { line, column };
}

export function computeDocumentStats(content: string): DocumentStats {
  const characters = content.length;
  const charactersNoSpaces = content.replace(/\s/g, '').length;
  const trimmed = content.trim();
  const words = trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
  const lines = content.length === 0 ? 1 : content.split('\n').length;
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  return {
    lines,
    words,
    characters,
    charactersNoSpaces,
    readingMinutes,
  };
}

export function getOffsetForLine(content: string, targetLine: number): number {
  if (targetLine <= 1) return 0;

  let currentLine = 1;
  for (let i = 0; i < content.length; i++) {
    if (content.charCodeAt(i) === 10) {
      currentLine++;
      if (currentLine === targetLine) {
        return i + 1;
      }
    }
  }
  return content.length;
}

export function detectLineEnding(content: string): LineEnding {
  return content.includes('\r\n') ? 'CRLF' : 'LF';
}

export function formatTimestampForNotepad(date: Date = new Date()): string {
  return date.toLocaleString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}
