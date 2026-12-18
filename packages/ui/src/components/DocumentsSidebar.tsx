import { Plus, X } from 'lucide-react';
import { computeDocumentStats, filterDocumentsByFolder, isTabDirty } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';
import { FolderBadgeIcon } from './MobileFoldersDrawer';

export function DocumentsSidebar() {
  const { state, switchTab, newTab, selectFolder, updateSettings, setModal } = useNotepad();

  if (!state.settings.showSidebar || state.isZenMode) {
    return null;
  }

  const visibleTabs = filterDocumentsByFolder(state.tabs, state.selectedFolder, state.folders);

  return (
    <aside className="notes-sidebar" aria-label="Documents sidebar">
      <div className="sidebar-header">
        <span>Notes ({visibleTabs.length})</span>
        <div style={{ display: 'flex', gap: 2 }}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setModal('new-folder')}
            title="New Folder"
            aria-label="New Folder"
          >
            +Folder
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => newTab()}
            title="New Document"
            aria-label="New Document"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => updateSettings({ showSidebar: false })}
            title="Close Sidebar"
            aria-label="Close Sidebar"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="sidebar-folder-pills">
        <button
          type="button"
          className={`sidebar-folder-pill ${state.selectedFolder === 'all' ? 'active' : ''}`}
          onClick={() => selectFolder('all')}
        >
          All
        </button>
        {state.folders.slice(0, 5).map((f) => (
          <button
            key={f.id}
            type="button"
            className={`sidebar-folder-pill ${state.selectedFolder === f.id ? 'active' : ''}`}
            onClick={() => selectFolder(f.id)}
          >
            <FolderBadgeIcon color={f.color} size={12} />
            <span>{f.name}</span>
          </button>
        ))}
      </div>

      <div className="sidebar-list">
        {visibleTabs.map((tab) => {
          const isActive = tab.id === state.activeTabId;
          const dirty = isTabDirty(tab);
          const stats = computeDocumentStats(tab.content);
          const firstLine =
            tab.content
              .split('\n')
              .map((l) => l.trim())
              .find((l) => l.length > 0) ?? 'Empty document';

          return (
            <button
              key={tab.id}
              type="button"
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              onClick={() => switchTab(tab.id)}
            >
              <div className="sidebar-item-top">
                <span className="sidebar-item-name">{tab.title}</span>
                {dirty && <span className="dirty-indicator" title="Unsaved changes" />}
              </div>
              <div className="sidebar-item-preview">{firstLine}</div>
              <div className="sidebar-item-meta">
                {stats.words} words · {stats.lines} lines
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
