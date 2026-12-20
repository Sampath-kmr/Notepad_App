import type { ReactNode } from 'react';

/**
 * Highlights case-insensitive occurrences of `query` inside `text` safely without innerHTML.
 */
export function renderHighlightedText(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;

  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let keyIdx = 0;

  while (cursor < text.length) {
    const matchIndex = lowerText.indexOf(lowerQuery, cursor);
    if (matchIndex === -1) {
      parts.push(text.slice(cursor));
      break;
    }
    if (matchIndex > cursor) {
      parts.push(text.slice(cursor, matchIndex));
    }
    parts.push(
      <mark key={keyIdx++} className="search-match-mark">
        {text.slice(matchIndex, matchIndex + trimmed.length)}
      </mark>,
    );
    cursor = matchIndex + trimmed.length;
  }

  return parts.length > 0 ? parts : text;
}
