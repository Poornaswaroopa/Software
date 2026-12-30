import React from 'react';
import { SysIcon } from '../components/Icons';
import { HoldAction } from '../interaction/HoldAction';
import { WINDAR_PHYSICAL_SPECS } from '../spatial/displayConfig';
import { useOS } from '../state/OSContext';

/**
 * Physical Home Button — exact 5 cm × 2 cm proportional hardware surface.
 */
export const PhysicalHomeButton: React.FC = () => {
  const { layout, settings, goHome } = useOS();

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <HoldAction
        id="physical-home-button"
        label="Home"
        onActivate={goHome}
        className="physical-home-btn"
        style={{
          width: `${layout.homeButton.width}px`,
          height: `${layout.homeButton.height}px`,
        }}
      >
        <SysIcon.Home size={Math.max(9, Math.min(13, layout.homeButton.height * 0.44))} />
        {layout.homeButton.width >= 48 && <span>HOME</span>}
        <span className="home-led-strip" aria-hidden="true" />
      </HoldAction>
      {settings.ar.showSpatialRuler && (
        <span className="control-spec-sublabel">
          {WINDAR_PHYSICAL_SPECS.homeButton.widthCm}×{WINDAR_PHYSICAL_SPECS.homeButton.heightCm} cm
        </span>
      )}
    </div>
  );
};
