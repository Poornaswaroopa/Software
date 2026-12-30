import React, { useEffect, useRef } from 'react';
import { SysIcon } from '../components/Icons';
import { useOS } from '../state/OSContext';

/**
 * AR Mode Backdrop Stage.
 * Preserves transparent passthrough experience via native Android Camera2,
 * Web getUserMedia, OR clearly labeled replaceable simulated scenes.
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

/**
 * Compact bottom spatial hardware control dock visible in AR and VR modes.
 * Provides direct 1-tap controls for Live Camera, Lens Flip (Rear/Front),
 * on-device MediaPipe Hand Tracking, Android XR Passthrough Dimmer, and Recenter.
 */
export const ARPlacementOverlay: React.FC = () => {
  const {
    settings,
    updateSettings,
    liveCameraStream,
    nativeCameraActive,
    cameraFacing,
    handTrackingActive,
    handDetected,
    enableLiveCamera,
    disableLiveCamera,
    flipCamera,
    enableHandTracking,
    disableHandTracking,
    recenterSpatial,
  } = useOS();

  const isLive = Boolean(liveCameraStream || nativeCameraActive);
  const isVR = settings.mode === 'vr';

  return (
    <div className="placement-anchor-reticle" role="region" aria-label="Spatial Camera and Hand Controls">
      <span className={`source-honesty-dot ${isLive ? 'live' : 'sim'}`} />
      <span>
        {isVR
          ? isLive
            ? `XR CAM (${cameraFacing.toUpperCase()})`
            : 'VR SIM'
          : isLive
            ? `CAM LIVE (${cameraFacing.toUpperCase()})`
            : `SIM · ${settings.ar.backgroundId.toUpperCase()}`}
      </span>

      <span className="topbar-sep" />
      <button
        id="btn-toggle-camera"
        type="button"
        className={`app-btn ${isLive ? 'active' : ''}`}
        style={{ height: 22, padding: '0 8px', fontSize: 9.5 }}
        onClick={() => (isLive ? disableLiveCamera() : void enableLiveCamera())}
      >
        <SysIcon.Camera size={11} />
        {isLive ? 'Cam Off' : 'Camera'}
      </button>

      {isLive && (
        <button
          id="btn-flip-camera"
          type="button"
          className="app-btn"
          style={{ height: 22, padding: '0 7px', fontSize: 9.5 }}
          onClick={flipCamera}
          title="Switch rear/front camera lens"
        >
          <SysIcon.Refresh size={10} />
          {cameraFacing === 'back' ? 'Front' : 'Rear'}
        </button>
      )}

      <span className="topbar-sep" />
      <button
        id="btn-toggle-hand"
        type="button"
        className={`app-btn ${handTrackingActive ? 'active' : 'primary'}`}
        style={{ height: 22, padding: '0 8px', fontSize: 9.5 }}
        onClick={() => (handTrackingActive ? disableHandTracking() : enableHandTracking())}
      >
        <span
          className={`source-honesty-dot ${handTrackingActive ? (handDetected ? 'live' : 'sim') : ''}`}
          style={!handTrackingActive ? { background: 'rgba(255,255,255,0.4)' } : undefined}
        />
        <SysIcon.Hand size={11} />
        {handTrackingActive ? (handDetected ? 'Hand Live' : 'Scanning') : 'Hand Track'}
      </button>

      {isVR && (
        <>
          <span className="topbar-sep" />
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }} title="Android XR Passthrough vs Immersion dimmer">
            <span style={{ fontSize: 8.5, color: 'var(--text-muted)' }}>DIM</span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.vr.passthroughMode === 'immersive' ? 100 : settings.vr.passthroughMode === 'passthrough' ? 0 : settings.vr.environmentDimmer}
              className="curve-slider"
              style={{ width: 64 }}
              aria-label="VR Passthrough Dimmer"
              onChange={(e) => {
                const v = Number(e.target.value);
                updateSettings((p) => ({
                  ...p,
                  vr: {
                    ...p.vr,
                    passthroughMode: v === 0 ? 'passthrough' : v === 100 ? 'immersive' : 'blended',
                    environmentDimmer: v,
                  },
                }));
              }}
            />
          </div>
          <button
            id="btn-vr-recenter"
            type="button"
            className="app-btn"
            style={{ height: 22, padding: '0 7px', fontSize: 9.5 }}
            onClick={recenterSpatial}
          >
            Recenter
          </button>
        </>
      )}
    </div>
  );
};
