import React, { useRef } from 'react';
import { APP_REGISTRY } from '../apps/registry';
import { AppIcon, SysIcon } from '../components/Icons';
import type { WindowInstance } from '../core/types';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

interface SpatialWindowProps {
  win: WindowInstance;
  children: React.ReactNode;
}

export const SpatialWindow: React.FC<SpatialWindowProps> = ({ win, children }) => {
  const {
    focusedWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    moveWindow,
    resizeWindow,
  } = useOS();

  const manifest = APP_REGISTRY[win.appId];
  const isFocused = focusedWindowId === win.id;
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);

  if (win.minimized) return null;

  const isSim =
    manifest.integrationType === 'simulated-native' || manifest.integrationType === 'protocol-bridge';

  const onTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    focusWindow(win.id);
    if (win.maximized) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
  };

  const onTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    moveWindow(
      win.id,
      dragRef.current.origX + (e.clientX - dragRef.current.startX),
      dragRef.current.origY + (e.clientY - dragRef.current.startY),
    );
  };

  const onTitlePointerUp = () => {
    dragRef.current = null;
  };

  const onResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    focusWindow(win.id);
    if (win.maximized) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    resizeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: win.width,
      origH: win.height,
    };
  };

  const onResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!resizeRef.current) return;
    resizeWindow(
      win.id,
      resizeRef.current.origW + (e.clientX - resizeRef.current.startX),
      resizeRef.current.origH + (e.clientY - resizeRef.current.startY),
    );
  };

  const onResizePointerUp = () => {
    resizeRef.current = null;
  };

  return (
    <section
      className={`spatial-window ${isFocused ? 'focused' : ''} ${win.maximized ? 'maximized' : ''}`}
      style={{
        left: `${win.x}px`,
        top: `${win.y}px`,
        width: `${win.width}px`,
        height: `${win.height}px`,
        zIndex: win.zIndex,
      }}
      aria-label={`${win.title} window`}
      onPointerDown={() => focusWindow(win.id)}
    >
      <header
        className="window-titlebar"
        onPointerDown={onTitlePointerDown}
        onPointerMove={onTitlePointerMove}
        onPointerUp={onTitlePointerUp}
        onPointerCancel={onTitlePointerUp}
      >
        <div className="window-title-left">
          <AppIcon appId={win.appId} size={16} />
          <span className="window-title-text">{win.title}</span>
          {manifest.integrationType === 'web-entry' && (
            <span className="window-badge">Web Entry</span>
          )}
          {isSim && (
            <span className="window-badge sim">Simulated Bridge</span>
          )}
        </div>
        <div className="window-controls">
          <HoldAction
            label={`Minimize ${win.title}`}
            onActivate={() => minimizeWindow(win.id)}
            className="win-ctrl-btn"
            showInlineBadge={false}
          >
            <SysIcon.Minimize size={11} />
          </HoldAction>
          <HoldAction
            label={win.maximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
            onActivate={() => toggleMaximizeWindow(win.id)}
            className="win-ctrl-btn"
            showInlineBadge={false}
          >
            <SysIcon.Maximize size={10} />
          </HoldAction>
          <HoldAction
            label={`Close ${win.title}`}
            onActivate={() => closeWindow(win.id)}
            className="win-ctrl-btn close"
            showInlineBadge={false}
          >
            <SysIcon.Close size={11} />
          </HoldAction>
        </div>
      </header>

      <div className="window-content">{children}</div>

      {!win.maximized && (
        <div
          className="window-resize-handle"
          onPointerDown={onResizePointerDown}
          onPointerMove={onResizePointerMove}
          onPointerUp={onResizePointerUp}
          onPointerCancel={onResizePointerUp}
          aria-hidden="true"
        />
      )}
    </section>
  );
};
