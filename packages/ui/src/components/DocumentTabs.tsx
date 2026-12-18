import { useState } from 'react';
import { FileText, Plus, X } from 'lucide-react';
import { isTabDirty } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';

export function DocumentTabs() {
  const { state, newTab, closeTab, switchTab, renameTab } = useNotepad();
  const [editingTabId, setEditingTabId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const beginRename = (tabId: string, currentTitle: string) => {
    setEditingTabId(tabId);
    setDraftTitle(currentTitle);
  };

  const commitRename = () => {
    if (editingTabId && draftTitle.trim()) {
      renameTab(editingTabId, draftTitle.trim());
    }
    setEditingTabId(null);
  };

  return (
    <div className="tab-strip" role="tablist" aria-label="Open documents">
      {state.tabs.map((tab) => {
        const isActive = tab.id === state.activeTabId;
        const dirty = isTabDirty(tab);
        const isEditing = editingTabId === tab.id;

        return (
          <div
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            tabIndex={0}
            className={`doc-tab ${isActive ? 'active' : ''}`}
            onClick={() => switchTab(tab.id)}
            onDoubleClick={() => beginRename(tab.id, tab.title)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                switchTab(tab.id);
              }
            }}
            title={`${tab.title} (Double-tap to rename)`}
          >
            <FileText size={13} style={{ flexShrink: 0, opacity: 0.75 }} />
            {isEditing ? (
              <input
                className="doc-tab-rename"
                value={draftTitle}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={commitRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') setEditingTabId(null);
                }}
              />
            ) : (
              <span className="doc-tab-title">{tab.title}</span>
            )}

            <button
              type="button"
              className="doc-tab-action"
              aria-label={`Close ${tab.title}`}
              onClick={(e) => {
                e.stopPropagation();
                closeTab(tab.id);
              }}
            >
              {dirty && <span className="dirty-indicator" aria-hidden="true" />}
              <X size={13} />
            </button>
          </div>
        );
      })}

      <button
        type="button"
        className="new-tab-btn"
        onClick={() => newTab()}
        title="New Tab (Ctrl+N)"
        aria-label="New Tab"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
