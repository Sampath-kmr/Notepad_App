import { useEffect, useMemo, useRef } from 'react';
import { ChevronDown, ChevronRight, ChevronUp, X } from 'lucide-react';
import { findAllMatches, replaceAllMatches, replaceMatchAt } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';

export function FindReplaceBar() {
  const {
    state,
    activeTab,
    updateFind,
    closeFind,
    updateContent,
    focusEditor,
    showToast,
  } = useNotepad();

  const { findReplace } = state;
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (findReplace.isOpen) {
      window.requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [findReplace.isOpen]);

  const matches = useMemo(
    () =>
      findAllMatches(activeTab.content, findReplace.query, {
        matchCase: findReplace.matchCase,
        wholeWord: findReplace.wholeWord,
      }),
    [activeTab.content, findReplace.query, findReplace.matchCase, findReplace.wholeWord],
  );

  const safeIndex =
    matches.length === 0 ? 0 : Math.min(findReplace.activeMatchIndex, matches.length - 1);

  const jumpToMatch = (idx: number) => {
    if (matches.length === 0) return;
    const wrapped = (idx + matches.length) % matches.length;
    updateFind({ activeMatchIndex: wrapped });
    const match = matches[wrapped];
    focusEditor(match.start, match.end);
  };

  const handleReplaceOne = () => {
    if (matches.length === 0) return;
    const current = matches[safeIndex];
    const { nextContent, nextOffset } = replaceMatchAt(
      activeTab.content,
      current,
      findReplace.replaceWith,
    );
    updateContent(nextContent, nextOffset);
    focusEditor(nextOffset);
  };

  const handleReplaceAll = () => {
    if (matches.length === 0) return;
    const { nextContent, count } = replaceAllMatches(
      activeTab.content,
      findReplace.query,
      findReplace.replaceWith,
      {
        matchCase: findReplace.matchCase,
        wholeWord: findReplace.wholeWord,
      },
    );
    updateContent(nextContent, 0);
    showToast(`Replaced ${count} occurrence${count === 1 ? '' : 's'}`);
  };

  if (!findReplace.isOpen) return null;

  return (
    <section className="find-overlay" aria-label="Find and Replace">
      <div className="find-row">
        <button
          type="button"
          className="find-toggle-btn"
          onClick={() => updateFind({ showReplace: !findReplace.showReplace })}
          aria-label="Toggle Replace"
        >
          {findReplace.showReplace ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>

        <div className="find-input-wrap">
          <input
            ref={searchInputRef}
            className="find-input"
            placeholder="Find..."
            value={findReplace.query}
            onChange={(e) => updateFind({ query: e.target.value, activeMatchIndex: 0 })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                jumpToMatch(e.shiftKey ? safeIndex - 1 : safeIndex + 1);
              } else if (e.key === 'Escape') {
                closeFind();
              }
            }}
          />
          <span className="find-count">
            {!findReplace.query
              ? ''
              : matches.length === 0
                ? '0/0'
                : `${safeIndex + 1}/${matches.length}`}
          </span>
        </div>

        <button
          type="button"
          className={`find-toggle-btn ${findReplace.matchCase ? 'active' : ''}`}
          onClick={() => updateFind({ matchCase: !findReplace.matchCase, activeMatchIndex: 0 })}
          title="Match Case"
        >
          Aa
        </button>
        <button
          type="button"
          className={`find-toggle-btn ${findReplace.wholeWord ? 'active' : ''}`}
          onClick={() => updateFind({ wholeWord: !findReplace.wholeWord, activeMatchIndex: 0 })}
          title="Whole Word"
        >
          \b
        </button>
        <button
          type="button"
          className="find-toggle-btn"
          disabled={matches.length === 0}
          onClick={() => jumpToMatch(safeIndex - 1)}
          aria-label="Previous Match"
        >
          <ChevronUp size={15} />
        </button>
        <button
          type="button"
          className="find-toggle-btn"
          disabled={matches.length === 0}
          onClick={() => jumpToMatch(safeIndex + 1)}
          aria-label="Next Match"
        >
          <ChevronDown size={15} />
        </button>
        <button
          type="button"
          className="find-toggle-btn"
          onClick={closeFind}
          aria-label="Close Find"
        >
          <X size={15} />
        </button>
      </div>

      {findReplace.showReplace && (
        <div className="find-row">
          <div className="find-input-wrap">
            <input
              className="find-input"
              placeholder="Replace with..."
              value={findReplace.replaceWith}
              onChange={(e) => updateFind({ replaceWith: e.target.value })}
            />
          </div>
          <button
            type="button"
            className="find-action-btn"
            disabled={matches.length === 0}
            onClick={handleReplaceOne}
          >
            Replace
          </button>
          <button
            type="button"
            className="find-action-btn"
            disabled={matches.length === 0}
            onClick={handleReplaceAll}
          >
            All
          </button>
        </div>
      )}
    </section>
  );
}
