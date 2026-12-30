import React, { useMemo, useRef, useState } from 'react';
import { SysIcon } from '../components/Icons';
import { formatBytes } from '../core/kernel';
import type { VFSNode } from '../core/types';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';
import { getBreadcrumb, getChildNodes } from './vfs';

const SIDEBAR_ROOTS = [
  { id: 'dir-home', label: '/home' },
  { id: 'dir-pictures', label: 'Pictures' },
  { id: 'dir-documents', label: 'Documents' },
  { id: 'dir-downloads', label: 'Downloads' },
  { id: 'dir-config', label: '/config' },
  { id: 'dir-system', label: '/system' },
  { id: 'dir-packages', label: '/packages' },
];

export const FileManagerApp: React.FC = () => {
  const {
    vfsNodes,
    createVFSFolder,
    createVFSFile,
    updateVFSFileContent,
    renameVFSNode,
    deleteVFSNode,
    uploadHostFilesToVFS,
    openApp,
    pushToast,
  } = useOS();

  const [currentFolderId, setCurrentFolderId] = useState('dir-home');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [editingFile, setEditingFile] = useState<VFSNode | null>(null);
  const [editorText, setEditorText] = useState('');
  const [newNamePrompt, setNewNamePrompt] = useState<'folder' | 'file' | 'rename' | null>(null);
  const [draftName, setDraftName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const children = useMemo(() => getChildNodes(vfsNodes, currentFolderId), [vfsNodes, currentFolderId]);
  const breadcrumb = useMemo(() => getBreadcrumb(vfsNodes, currentFolderId), [vfsNodes, currentFolderId]);
  const selected = useMemo(() => vfsNodes.find((n) => n.id === selectedId) ?? null, [vfsNodes, selectedId]);
  const currentFolder = useMemo(() => vfsNodes.find((n) => n.id === currentFolderId) ?? null, [vfsNodes, currentFolderId]);

  const openNode = (node: VFSNode) => {
    if (node.type === 'folder') {
      setCurrentFolderId(node.id);
      setSelectedId(null);
      return;
    }
    if (node.assetUrl) {
      openApp('images', { imageId: node.id });
      return;
    }
    setEditingFile(node);
    setEditorText(node.content ?? '');
  };

  const submitPrompt = () => {
    if (newNamePrompt === 'folder') {
      const res = createVFSFolder(currentFolderId, draftName);
      if (!res.ok && res.error) pushToast('Folder Error', res.error, 'warning');
    } else if (newNamePrompt === 'file') {
      const name = draftName.includes('.') ? draftName : `${draftName}.txt`;
      const res = createVFSFile(currentFolderId, name, '');
      if (!res.ok && res.error) pushToast('File Error', res.error, 'warning');
    } else if (newNamePrompt === 'rename' && selected) {
      const res = renameVFSNode(selected.id, draftName);
      if (!res.ok && res.error) pushToast('Rename Error', res.error, 'warning');
    }
    setDraftName('');
    setNewNamePrompt(null);
  };

  return (
    <div className="app-root">
      <div className="app-toolbar">
        <div className="mono" style={{ display: 'flex', alignItems: 'center', gap: 3, flex: 1, fontSize: 10, overflow: 'hidden' }}>
          {breadcrumb.map((b, idx) => (
            <React.Fragment key={b.id}>
              {idx > 0 && <span style={{ opacity: 0.45 }}>/</span>}
              <button
                type="button"
                style={{ color: idx === breadcrumb.length - 1 ? 'var(--accent-ice)' : 'var(--text-secondary)' }}
                onClick={() => {
                  setCurrentFolderId(b.id);
                  setSelectedId(null);
                  setEditingFile(null);
                }}
              >
                {b.name === '/' ? 'root' : b.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        <HoldAction
          label="New Folder"
          onActivate={() => {
            setDraftName('');
            setNewNamePrompt('folder');
          }}
          showInlineBadge={false}
          className="app-btn"
          disabled={currentFolder?.readonly}
        >
          + Folder
        </HoldAction>
        <HoldAction
          label="New File"
          onActivate={() => {
            setDraftName('');
            setNewNamePrompt('file');
          }}
          showInlineBadge={false}
          className="app-btn"
          disabled={currentFolder?.readonly}
        >
          + File
        </HoldAction>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.length) {
              void uploadHostFilesToVFS(currentFolderId, e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button type="button" className="app-btn" onClick={() => fileInputRef.current?.click()} disabled={currentFolder?.readonly}>
          Import
        </button>
        <HoldAction
          label="Toggle View"
          onActivate={() => setViewMode((m) => (m === 'grid' ? 'list' : 'grid'))}
          showInlineBadge={false}
          className="app-btn"
        >
          {viewMode === 'grid' ? 'List' : 'Grid'}
        </HoldAction>
      </div>

      {newNamePrompt && (
        <div className="app-banner info">
          <span>{newNamePrompt === 'folder' ? 'New Folder Name:' : newNamePrompt === 'file' ? 'New Text File:' : 'Rename Selected:'}</span>
          <div style={{ display: 'flex', gap: 5 }}>
            <input
              type="text"
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitPrompt();
                if (e.key === 'Escape') setNewNamePrompt(null);
              }}
              className="app-input"
              style={{ width: 150, height: 22 }}
            />
            <button type="button" className="app-btn primary" style={{ height: 22 }} onClick={submitPrompt}>
              Save
            </button>
            <button type="button" className="app-btn" style={{ height: 22 }} onClick={() => setNewNamePrompt(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="fm-layout">
        <aside className="fm-sidebar" aria-label="CURVEOS Partitions and Folders">
          {SIDEBAR_ROOTS.map((r) => (
            <button
              key={r.id}
              type="button"
              className={`fm-nav-item ${currentFolderId === r.id ? 'active' : ''}`}
              onClick={() => {
                setCurrentFolderId(r.id);
                setSelectedId(null);
                setEditingFile(null);
              }}
            >
              <SysIcon.Folder size={13} />
              <span>{r.label}</span>
            </button>
          ))}
        </aside>

        <div className="app-body-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {editingFile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minHeight: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontSize: 10.5 }}>
                  {editingFile.name} {editingFile.readonly ? '(Read-only)' : ''}
                </span>
                <div style={{ display: 'flex', gap: 5 }}>
                  {!editingFile.readonly && (
                    <HoldAction
                      label="Save File"
                      onActivate={() => {
                        updateVFSFileContent(editingFile.id, editorText);
                        pushToast('Saved File', editingFile.name, 'success');
                      }}
                      showInlineBadge={false}
                      className="app-btn primary"
                    >
                      Save (5s)
                    </HoldAction>
                  )}
                  <HoldAction
                    label="Close Editor"
                    onActivate={() => setEditingFile(null)}
                    showInlineBadge={false}
                    className="app-btn"
                  >
                    Back
                  </HoldAction>
                </div>
              </div>
              <textarea
                value={editorText}
                readOnly={editingFile.readonly}
                onChange={(e) => setEditorText(e.target.value)}
                className="app-input mono"
                style={{ flex: 1, minHeight: 140, padding: 10, resize: 'none', lineHeight: 1.45 }}
              />
            </div>
          ) : (
            <>
              {children.length === 0 ? (
                <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-muted)', padding: 16, textAlign: 'center' }}>
                  Empty folder.
                </div>
              ) : viewMode === 'grid' ? (
                <div className="fm-items-grid">
                  {children.map((node) => (
                    <button
                      key={node.id}
                      type="button"
                      className={`fm-item-card ${selectedId === node.id ? 'selected' : ''}`}
                      onClick={() => setSelectedId(node.id)}
                      onDoubleClick={() => openNode(node)}
                    >
                      {node.type === 'folder' ? (
                        <SysIcon.Folder size={26} />
                      ) : node.assetUrl ? (
                        <img
                          src={node.assetUrl}
                          alt=""
                          style={{ width: 34, height: 24, objectFit: 'cover', borderRadius: 4, border: '1px solid rgba(255,255,255,0.22)' }}
                        />
                      ) : (
                        <SysIcon.File size={24} />
                      )}
                      <span style={{ fontSize: 10, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {node.name}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <table className="fm-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Partition</th>
                      <th>Size</th>
                      <th>Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {children.map((node) => (
                      <tr
                        key={node.id}
                        className={selectedId === node.id ? 'fm-row-selected' : ''}
                        onClick={() => setSelectedId(node.id)}
                        onDoubleClick={() => openNode(node)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>{node.type === 'folder' ? '📁 ' : ''}{node.name}</td>
                        <td className="mono">/{node.partition}</td>
                        <td className="mono">{node.type === 'folder' ? '—' : formatBytes(node.sizeBytes)}</td>
                        <td className="mono">{node.readonly ? 'RO' : 'RW'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {selected && (
                <div className="card-surface" style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                  <div className="mono" style={{ fontSize: 9.5 }}>
                    {selected.name} · {selected.type === 'folder' ? 'Folder' : formatBytes(selected.sizeBytes)}
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <HoldAction
                      label={`Open ${selected.name}`}
                      onActivate={() => openNode(selected)}
                      showInlineBadge={false}
                      className="app-btn primary"
                      style={{ height: 22, fontSize: 10 }}
                    >
                      Open
                    </HoldAction>
                    {!selected.readonly && (
                      <>
                        <HoldAction
                          label="Rename"
                          onActivate={() => {
                            setDraftName(selected.name);
                            setNewNamePrompt('rename');
                          }}
                          showInlineBadge={false}
                          className="app-btn"
                          style={{ height: 22, fontSize: 10 }}
                        >
                          Rename
                        </HoldAction>
                        <HoldAction
                          label={`Delete ${selected.name}`}
                          onActivate={() => {
                            deleteVFSNode(selected.id);
                            setSelectedId(null);
                          }}
                          showInlineBadge={false}
                          className="app-btn danger"
                          style={{ height: 22, fontSize: 10 }}
                        >
                          Delete
                        </HoldAction>
                      </>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
