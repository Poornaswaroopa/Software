import React, { useEffect, useRef } from 'react';
import { SysIcon } from '../components/Icons';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

/**
 * AR Mode Backdrop Stage.
 * Preserves transparent passthrough experience via real getUserMedia camera OR
 * clearly marked replaceable simulated backgrounds (Studio / Terrace / Custom image).
 */
export const ARModeBackdrop: React.FC = () => {
  const { settings, liveCameraStream, nativeCameraActive } = useOS();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (liveCameraStream && settings.ar.backgroundId === 'live-camera') {
      video.srcObject = liveCameraStream;
      void video.play().catch(() => {});
    } else {
      video.srcObject = null;
    }
  }, [liveCameraStream, settings.ar.backgroundId]);

  const isWebLive = Boolean(liveCameraStream && settings.ar.backgroundId === 'live-camera');
  const isNativeLive = Boolean(nativeCameraActive && settings.ar.backgroundId === 'live-camera');
  const imgSrc =
    settings.ar.backgroundId === 'custom' && settings.ar.customBackgroundUrl
      ? settings.ar.customBackgroundUrl
      : settings.ar.backgroundId === 'terrace'
        ? './assets/ar_terrace_outdoor.jpg'
        : './assets/ar_studio_room.jpg';

  return (
    <div className="ar-backdrop" aria-hidden="true">
      {isNativeLive ? null : isWebLive ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="ar-backdrop-media"
        />
      ) : (
        <img
          src={imgSrc}
          alt=""
          className="ar-backdrop-media"
          draggable={false}
        />
      )}
      {!isNativeLive && <div className="ar-backdrop-scrim" />}
    </div>
  );
};

export const ARPlacementOverlay: React.FC = () => {
  const { settings, updateSettings, liveCameraStream, nativeCameraActive, enableLiveCamera, disableLiveCamera } = useOS();
  if (settings.mode !== 'ar') return null;

  const isLive = Boolean((liveCameraStream || nativeCameraActive) && settings.ar.backgroundId === 'live-camera');

  return (
    <div className="placement-anchor-reticle">
      <span className={`source-honesty-dot ${isLive ? 'live' : 'sim'}`} />
      <span>
        {isLive
          ? 'LIVE CAMERA (NO SLAM)'
          : `SIMULATED AR FEED · ${settings.ar.backgroundId.toUpperCase()}`}
      </span>
      {settings.ar.showPlacementAnchor && (
        <>
          <span className="topbar-sep" />
          <span>
            Offset {settings.ar.placementOffsetCm.x >= 0 ? '+' : ''}
            {settings.ar.placementOffsetCm.x}cm, {settings.ar.placementOffsetCm.y >= 0 ? '+' : ''}
            {settings.ar.placementOffsetCm.y}cm
          </span>
          <HoldAction
            label="Reset Anchor"
            onActivate={() =>
              updateSettings((p) => ({
                ...p,
                ar: { ...p.ar, placementOffsetCm: { x: 0, y: 0 } },
              }))
            }
            showInlineBadge={false}
            className="app-btn"
            style={{ height: 20, padding: '0 6px', fontSize: 9 }}
          >
            Center
          </HoldAction>
        </>
      )}
      <span className="topbar-sep" />
      <HoldAction
        label={isLive ? 'Use Simulated Feed' : 'Try Live Camera'}
        onActivate={() => (isLive ? disableLiveCamera() : void enableLiveCamera())}
        showInlineBadge={false}
        className="app-btn"
        style={{ height: 20, padding: '0 7px', fontSize: 9 }}
      >
        <SysIcon.Camera size={10} />
        {isLive ? 'Sim Feed' : 'Camera'}
      </HoldAction>
    </div>
  );
};
