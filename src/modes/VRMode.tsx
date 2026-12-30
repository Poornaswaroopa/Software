import React, { useEffect, useRef } from 'react';
import { useOS } from '../state/OSContext';

/**
 * Dedicated VR Sanctuary Environment Backdrop.
 * Renders a serene architectural horizon with subtle head/pointer depth parallax.
 * Distinct from AR Mode — zero blur, zero grid-mesh cliché, performance-conscious.
 */
export const VRModeBackdrop: React.FC = () => {
  const { settings } = useOS();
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

  return (
    <div className="vr-backdrop" aria-hidden="true">
      {settings.vr.ambientHorizon === 'sanctuary-dusk' ? (
        <img
          ref={imgRef}
          src="./assets/vr_horizon_space.jpg"
          alt=""
          className="vr-backdrop-media"
          draggable={false}
        />
      ) : (
        <div
          className="vr-backdrop-media"
          style={{
            background:
              'linear-gradient(180deg, #162231 0%, #24364a 48%, #101924 52%, #091017 100%)',
          }}
        />
      )}
      <div className="vr-backdrop-scrim" />
    </div>
  );
};
