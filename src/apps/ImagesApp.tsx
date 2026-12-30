import React, { useMemo, useRef, useState } from 'react';
import { SysIcon } from '../components/Icons';
import { formatBytes } from '../core/kernel';
import type { WindowInstance } from '../core/types';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

export const ImagesApp: React.FC<{ win: WindowInstance }> = ({ win }) => {
  const { vfsNodes, uploadHostFilesToVFS } = useOS();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const images = useMemo(
    () => vfsNodes.filter((n) => n.type === 'file' && n.assetUrl),
    [vfsNodes],
  );

  const [selectedId, setSelectedId] = useState<string | null>(win.payload?.imageId ?? null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const selected = useMemo(
    () => images.find((i) => i.id === selectedId) ?? null,
    [images, selectedId],
  );

  const stepImage = (dir: -1 | 1) => {
    if (!images.length || !selected) return;
    const idx = images.findIndex((i) => i.id === selected.id);
    const next = images[(idx + dir + images.length) % images.length];
    setSelectedId(next.id);
    setZoom(1);
    setRotation(0);
  };

  return (
    <div className="app-root">
      <div className="app-toolbar">
        {selected ? (
          <>
            <HoldAction
              label="Back to Grid"
              onActivate={() => {
                setSelectedId(null);
                setZoom(1);
                setRotation(0);
              }}
              showInlineBadge={false}
              className="app-btn"
            >
              ← Gallery
            </HoldAction>
            <span className="mono" style={{ fontSize: 10.5, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {selected.name} · {formatBytes(selected.sizeBytes)}
              {selected.meta?.width ? ` · ${selected.meta.width}×${selected.meta.height}` : ''}
            </span>
            <HoldAction
              label="Zoom Out"
              onActivate={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              showInlineBadge={false}
              className="app-btn"
            >
              −
            </HoldAction>
            <span className="mono" style={{ fontSize: 10 }}>{Math.round(zoom * 100)}%</span>
            <HoldAction
              label="Zoom In"
              onActivate={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
              showInlineBadge={false}
              className="app-btn"
            >
              +
            </HoldAction>
            <HoldAction
              label="Rotate"
              onActivate={() => setRotation((r) => (r + 90) % 360)}
              showInlineBadge={false}
              className="app-btn"
            >
              <SysIcon.Refresh size={11} />
            </HoldAction>
            <HoldAction
              label="Fullscreen View"
              onActivate={() => setFullscreen(true)}
              showInlineBadge={false}
              className="app-btn primary"
            >
              <SysIcon.Fullscreen size={11} />
              Fullscreen
            </HoldAction>
          </>
        ) : (
          <>
            <span className="mono" style={{ fontSize: 10.5, flex: 1, color: 'var(--text-secondary)' }}>
              /home/Pictures · {images.length} images (Local VFS)
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files?.length) {
                  void uploadHostFilesToVFS('dir-pictures', e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              className="app-btn primary"
              onClick={() => fileInputRef.current?.click()}
            >
              + Import Image
            </button>
          </>
        )}
      </div>

      {selected ? (
        <div className="image-viewer-stage">
          <img
            src={selected.assetUrl}
            alt={selected.name}
            style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
            draggable={false}
          />
          <div style={{ position: 'absolute', left: 10, right: 10, bottom: 10, display: 'flex', justifyContent: 'space-between', pointerEvents: 'none' }}>
            <HoldAction
              label="Previous Image"
              onActivate={() => stepImage(-1)}
              showInlineBadge={false}
              className="app-btn"
              style={{ pointerEvents: 'auto' }}
            >
              ← Prev
            </HoldAction>
            <HoldAction
              label="Next Image"
              onActivate={() => stepImage(1)}
              showInlineBadge={false}
              className="app-btn"
              style={{ pointerEvents: 'auto' }}
            >
              Next →
            </HoldAction>
          </div>
        </div>
      ) : (
        <div className="app-body-scroll">
          <div className="images-grid">
            {images.map((img) => (
              <HoldAction
                key={img.id}
                label={`Open ${img.name}`}
                onActivate={() => {
                  setSelectedId(img.id);
                  setZoom(1);
                  setRotation(0);
                }}
                showInlineBadge={false}
                className="image-thumb-card"
              >
                <img src={img.assetUrl} alt={img.name} loading="lazy" />
                <div className="image-thumb-meta">
                  <div className="image-thumb-name">{img.name}</div>
                  <div className="image-thumb-sub">
                    {img.meta?.format ?? 'IMG'} · {formatBytes(img.sizeBytes)}
                  </div>
                </div>
              </HoldAction>
            ))}
          </div>
        </div>
      )}

      {fullscreen && selected && (
        <div className="image-fullscreen-overlay" role="dialog" aria-modal="true" aria-label="Fullscreen Image Viewer">
          <div className="app-toolbar" style={{ justifyContent: 'space-between' }}>
            <span className="mono">{selected.name} · Fullscreen Inspection</span>
            <div style={{ display: 'flex', gap: 6 }}>
              <HoldAction label="Prev" onActivate={() => stepImage(-1)} showInlineBadge={false} className="app-btn">
                ←
              </HoldAction>
              <HoldAction label="Next" onActivate={() => stepImage(1)} showInlineBadge={false} className="app-btn">
                →
              </HoldAction>
              <HoldAction
                label="Exit Fullscreen"
                onActivate={() => setFullscreen(false)}
                showInlineBadge={false}
                className="app-btn danger"
              >
                <SysIcon.Close size={11} />
                Exit
              </HoldAction>
            </div>
          </div>
          <div className="image-viewer-stage" style={{ background: 'transparent' }}>
            <img
              src={selected.assetUrl}
              alt={selected.name}
              style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
