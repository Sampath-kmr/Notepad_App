export interface SearchMatch {
  start: number;
  end: number;
}

export interface SearchOptions {
  matchCase: boolean;
  wholeWord: boolean;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findAllMatches(
  content: string,
  query: string,
  options: SearchOptions,
): SearchMatch[] {
  if (!query) return [];

  const escaped = escapeRegExp(query);
  const pattern = options.wholeWord ? `\\b${escaped}\\b` : escaped;
  const flags = options.matchCase ? 'g' : 'gi';
  const regex = new RegExp(pattern, flags);

  const matches: SearchMatch[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(content)) !== null) {
    matches.push({
      start: match.index,
      end: match.index + match[0].length,
    });
    if (match[0].length === 0) {
      regex.lastIndex++;
    }
  }

  return matches;
}

export function replaceMatchAt(
  content: string,
  match: SearchMatch,
  replacement: string,
): { nextContent: string; nextOffset: number } {
  const nextContent = content.slice(0, match.start) + replacement + content.slice(match.end);
  return {
    nextContent,
    nextOffset: match.start + replacement.length,
  };
}

export function replaceAllMatches(
  content: string,
  query: string,
  replacement: string,
  options: SearchOptions,
): { nextContent: string; count: number } {
  if (!query) {
    return { nextContent: content, count: 0 };
  }

  const matches = findAllMatches(content, query, options);
  if (matches.length === 0) {
    return { nextContent: content, count: 0 };
  }

  let result = '';
  let lastIndex = 0;

  for (const m of matches) {
    result += content.slice(lastIndex, m.start) + replacement;
    lastIndex = m.end;
  }
  result += content.slice(lastIndex);

  return {
    nextContent: result,
    count: matches.length,
  };
}
