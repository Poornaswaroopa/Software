import React, { useEffect, useRef } from 'react';
import { useOS } from '../state/OSContext';

/**
 * Android XR-style VR Environment Backdrop.
 * Supports three seamless modes over live Camera2 passthrough:
 *  - passthrough (0% dimmer): full live camera room behind curved 3D panels
 *  - blended (1–99% dimmer): live camera + translucent Sanctuary vignette/dimmer
 *  - immersive (100% dimmer): serene architectural VR Sanctuary horizon
 */
export const VRModeBackdrop: React.FC = () => {
  const { settings, nativeCameraActive, liveCameraStream } = useOS();
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!settings.vr.depthParallax || settings.renderQuality === 'performance') return;
    const onMove = (e: PointerEvent) => {
      if (!imgRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * -14;
      const ny = (e.clientY / window.innerHeight - 0.5) * -8;
      imgRef.current.style.transform = `scale(1.05) translate3d(${nx.toFixed(1)}px, ${ny.toFixed(1)}px, 0)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [settings.vr.depthParallax, settings.renderQuality]);

  const hasLiveCam = nativeCameraActive || Boolean(liveCameraStream);
  const effectiveDimmer =
    settings.vr.passthroughMode === 'immersive'
      ? 100
      : settings.vr.passthroughMode === 'passthrough'
        ? 0
        : settings.vr.environmentDimmer;

  const sanctuaryOpacity = hasLiveCam ? effectiveDimmer / 100 : 1;
  const scrimAlpha = hasLiveCam ? Math.min(0.62, 0.14 + (effectiveDimmer / 100) * 0.48) : 0.34;

  return (
    <div className="vr-backdrop" aria-hidden="true">
      {settings.vr.ambientHorizon === 'sanctuary-dusk' ? (
        <img
          ref={imgRef}
          src="./assets/vr_horizon_space.jpg"
          alt=""
          className="vr-backdrop-media"
          style={{
            opacity: sanctuaryOpacity,
            transition: 'opacity 180ms linear',
          }}
          draggable={false}
        />
      ) : (
        <div
          className="vr-backdrop-media"
          style={{
            opacity: sanctuaryOpacity,
            transition: 'opacity 180ms linear',
            background:
              'linear-gradient(180deg, #162231 0%, #24364a 48%, #101924 52%, #091017 100%)',
          }}
        />
      )}
      <div
        className="vr-backdrop-scrim"
        style={{
          background: `radial-gradient(ellipse 85% 80% at 50% 48%, rgba(8, 14, 24, ${(scrimAlpha * 0.45).toFixed(2)}) 0%, rgba(6, 11, 18, ${scrimAlpha.toFixed(2)}) 100%)`,
        }}
      />
    </div>
  );
};
