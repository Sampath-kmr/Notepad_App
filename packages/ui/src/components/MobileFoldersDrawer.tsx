import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderPlus,
  HelpCircle,
  SquarePen,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { countDocumentsInFolder, type FolderColor, type NoteFolder } from '@notepad/core';
import { useNotepad } from '../NotepadProvider';

const FOLDER_COLORS: Record<FolderColor, string> = {
  yellow: '#f2c94c',
  blue: '#6cb4f5',
  pink: '#f3a1b5',
  green: '#79c99b',
  purple: '#a78bfa',
};

export function FolderBadgeIcon({ color, size = 18 }: { color: FolderColor; size?: number }) {
  const fill = FOLDER_COLORS[color] ?? FOLDER_COLORS.yellow;
  return (
    <Folder
      size={size}
      color={fill}
      fill={fill}
      style={{ flexShrink: 0 }}
      aria-hidden="true"
    />
  );
}

export function MobileFoldersDrawer() {
  const {
    state,
    newTab,
    selectFolder,
    setDrawerOpen,
    setModal,
  } = useNotepad();

  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({
    'fld-travel': true,
  });

  const topFolders = state.folders.filter((f) => !f.parentId);
  const childrenByParent = new Map<string, NoteFolder[]>();
  for (const f of state.folders) {
    if (f.parentId) {
      const list = childrenByParent.get(f.parentId) ?? [];
      list.push(f);
      childrenByParent.set(f.parentId, list);
    }
  }

  const allCount = countDocumentsInFolder(state.tabs, 'all', state.folders);
  const uncategorizedCount = countDocumentsInFolder(state.tabs, 'uncategorized', state.folders);
  const trashCount = countDocumentsInFolder(state.tabs, 'trash', state.folders);

  const toggleExpand = (folderId: string) => {
    setExpandedParents((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  return (
    <aside
      className={`mobile-folders-drawer ${state.isDrawerOpen ? 'open' : ''}`}
      aria-label="Notes folders drawer"
      aria-hidden={!state.isDrawerOpen}
    >
      <div className="drawer-header">
        <h1 className="drawer-title">Notes</h1>
        <button
          type="button"
          className="drawer-header-btn"
          onClick={() => {
            setDrawerOpen(false);
            newTab();
          }}
          aria-label="Compose new note"
          title="New Note"
        >
          <SquarePen size={20} />
        </button>
      </div>

      <div className="drawer-scroll">
        {/* Top Smart Card: All & Uncategorized */}
        <div className="drawer-card">
          <button
            type="button"
            className={`drawer-row ${state.selectedFolder === 'all' ? 'active' : ''}`}
            onClick={() => selectFolder('all')}
          >
            <span className="drawer-row-left">
              <span className="smart-badge smart-all" aria-hidden="true">
                <StickyNote size={15} />
              </span>
              <span className="drawer-row-label">All</span>
            </span>
            <span className="drawer-row-right">
              <span className="drawer-count">{allCount}</span>
              <ChevronRight size={16} className="drawer-chevron" />
            </span>
          </button>

          <div className="drawer-divider" />

          <button
            type="button"
            className={`drawer-row ${state.selectedFolder === 'uncategorized' ? 'active' : ''}`}
            onClick={() => selectFolder('uncategorized')}
          >
            <span className="drawer-row-left">
              <span className="smart-badge smart-uncat" aria-hidden="true">
                <HelpCircle size={15} />
              </span>
              <span className="drawer-row-label">Uncategorized</span>
            </span>
            <span className="drawer-row-right">
              <span className="drawer-count">{uncategorizedCount}</span>
              <ChevronRight size={16} className="drawer-chevron" />
            </span>
          </button>

          <div className="drawer-divider" />

          <button
            type="button"
            className={`drawer-row ${state.selectedFolder === 'trash' ? 'active' : ''}`}
            onClick={() => selectFolder('trash')}
          >
            <span className="drawer-row-left">
              <span className="smart-badge smart-trash" aria-hidden="true">
                <Trash2 size={15} />
              </span>
              <span className="drawer-row-label">Trash</span>
            </span>
            <span className="drawer-row-right">
              <span className="drawer-count">{trashCount}</span>
              <ChevronRight size={16} className="drawer-chevron" />
            </span>
          </button>
        </div>

        {/* My folders section header */}
        <div className="drawer-section-header">
          <span>My folders</span>
          <button
            type="button"
            className="drawer-header-btn"
            onClick={() => {
              setDrawerOpen(false);
              setModal('new-folder');
            }}
            aria-label="Create new folder"
            title="New Folder"
          >
            <FolderPlus size={19} />
          </button>
        </div>

        {/* Folders grouped card */}
        <div className="drawer-card">
          {topFolders.map((folder, index) => {
            const subFolders = childrenByParent.get(folder.id) ?? [];
            const hasChildren = subFolders.length > 0;
            const isExpanded = Boolean(expandedParents[folder.id]);
            const count = countDocumentsInFolder(state.tabs, folder.id, state.folders);

            return (
              <div key={folder.id}>
                {index > 0 && <div className="drawer-divider" />}

                <div className={`drawer-row ${state.selectedFolder === folder.id ? 'active' : ''}`}>
                  <button
                    type="button"
                    className="drawer-row-main"
                    onClick={() => selectFolder(folder.id)}
                  >
                    <FolderBadgeIcon color={folder.color} size={19} />
                    <span className="drawer-row-label">{folder.name}</span>
                  </button>

                  <button
                    type="button"
                    className="drawer-row-expand"
                    onClick={() => (hasChildren ? toggleExpand(folder.id) : selectFolder(folder.id))}
                    aria-label={hasChildren ? `Toggle ${folder.name} subfolders` : `Open ${folder.name}`}
                  >
                    <span className="drawer-count">{count}</span>
                    {hasChildren ? (
                      <ChevronDown
                        size={16}
                        className={`drawer-chevron expandable ${isExpanded ? 'expanded' : ''}`}
                      />
                    ) : (
                      <ChevronRight size={16} className="drawer-chevron" />
                    )}
                  </button>
                </div>

                {hasChildren && (
                  <div className={`subfolder-collapse ${isExpanded ? 'open' : ''}`}>
                    <div className="subfolder-collapse-inner">
                      {subFolders.map((child) => {
                        const childCount = countDocumentsInFolder(state.tabs, child.id, state.folders);
                        return (
                          <button
                            key={child.id}
                            type="button"
                            className={`drawer-row subfolder-row ${state.selectedFolder === child.id ? 'active' : ''}`}
                            onClick={() => selectFolder(child.id)}
                          >
                            <span className="drawer-row-left">
                              <FolderBadgeIcon color={child.color} size={17} />
                              <span className="drawer-row-label">{child.name}</span>
                            </span>
                            <span className="drawer-row-right">
                              <span className="drawer-count">{childCount}</span>
                              <ChevronRight size={16} className="drawer-chevron" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="drawer-end-notice" role="status" aria-live="polite">
          <span className="drawer-end-dot" aria-hidden="true" />
          <span>there is no more to scroll to down</span>
        </div>
      </div>
    </aside>
  );
}
