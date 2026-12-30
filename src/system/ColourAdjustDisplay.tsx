import React from 'react';
import { SysIcon } from '../components/Icons';
import type { ColourPresetId } from '../core/types';
import { HoldAction } from '../interaction/HoldAction';
import { COLOUR_PRESETS, WINDAR_PHYSICAL_SPECS } from '../spatial/displayConfig';
import { useOS } from '../state/OSContext';

function kelvinToSwatch(k: number): string {
  if (k <= 4800) return '#f6be7b';
  if (k >= 7000) return '#9cd4ff';
  return '#eef4f8';
}

/**
 * Colour Adjustment Display — exact 10 cm × 2 cm proportional optical strip.
 * Clicking/holding opens the live expandable tuning bar for Brightness,
 * Colour Temperature (K), Colour Intensity (%), and Display Appearance Presets.
 */
export const ColourAdjustDisplay: React.FC = () => {
  const { layout, settings, colourPanelOpen, setColourPanelOpen } = useOS();
  const { colour } = settings;

  return (
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <HoldAction
        id="colour-adjust-display"
        label="Colour Display"
        onActivate={() => setColourPanelOpen(!colourPanelOpen)}
        showInlineBadge={false}
        className={`colour-strip-display ${colourPanelOpen ? 'expanded' : ''}`}
        style={{
          width: `${layout.colourAdjust.width}px`,
          height: `${layout.colourAdjust.height}px`,
        }}
      >
        <span className="colour-strip-spectrum" aria-hidden="true" />
        <span className="colour-strip-item">
          <SysIcon.Sun size={Math.max(8, Math.min(12, layout.colourAdjust.height * 0.42))} />
          <span>{colour.brightness}%</span>
        </span>
        {layout.colourAdjust.width >= 96 && (
          <span className="colour-strip-item">
            <span
              className="colour-strip-swatch"
              style={{ background: kelvinToSwatch(colour.temperature) }}
            />
            <span>{colour.temperature}K</span>
          </span>
        )}
        {layout.colourAdjust.width >= 122 && (
          <span className="colour-strip-item">
            <span className="colour-strip-label">INT</span>
            <span>{colour.intensity}%</span>
          </span>
        )}
      </HoldAction>
      {settings.ar.showSpatialRuler && (
        <span className="control-spec-sublabel">
          {WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.widthCm}×{WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.heightCm} cm · Colour
        </span>
      )}
    </div>
  );
};

export const ColourAdjustPopover: React.FC = () => {
  const { settings, updateSettings, applyColourPreset, colourPanelOpen, setColourPanelOpen } = useOS();
  if (!colourPanelOpen) return null;

  const { colour } = settings;

  return (
    <section className="floating-panel colour-popover-panel optical-corners" aria-label="Colour Adjustment Controls">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div className="display-font" style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.06em' }}>
            Colour Adjustment Display
          </div>
          <div className="mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
            10 × 2 cm Optical Calibration · Live Preview (Zero Blur)
          </div>
        </div>
        <HoldAction
          label="Close Colour Panel"
          onActivate={() => setColourPanelOpen(false)}
          className="win-ctrl-btn close"
          showInlineBadge={false}
        >
          <SysIcon.Close size={12} />
        </HoldAction>
      </div>

      <div className="qs-slider-row">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
          <span>Brightness</span>
          <span className="mono">{colour.brightness}%</span>
        </div>
        <input
          id="colour-brightness-slider"
          type="range"
          min={40}
          max={130}
          value={colour.brightness}
          className="curve-slider"
          onChange={(e) =>
            updateSettings((prev) => ({
              ...prev,
              colour: { ...prev.colour, brightness: Number(e.target.value) },
            }))
          }
        />
      </div>

      <div className="qs-slider-row">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
          <span>Colour Temperature</span>
          <span className="mono">{colour.temperature} K</span>
        </div>
        <input
          id="colour-temp-slider"
          type="range"
          min={3200}
          max={8500}
          step={100}
          value={colour.temperature}
          className="curve-slider"
          onChange={(e) =>
            updateSettings((prev) => ({
              ...prev,
              colour: { ...prev.colour, temperature: Number(e.target.value) },
            }))
          }
        />
      </div>

      <div className="qs-slider-row">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
          <span>Colour Intensity</span>
          <span className="mono">{colour.intensity}%</span>
        </div>
        <input
          id="colour-intensity-slider"
          type="range"
          min={40}
          max={150}
          value={colour.intensity}
          className="curve-slider"
          onChange={(e) =>
            updateSettings((prev) => ({
              ...prev,
              colour: { ...prev.colour, intensity: Number(e.target.value) },
            }))
          }
        />
      </div>

      <div style={{ marginTop: 8 }}>
        <div className="section-label">Display Appearance Presets</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {(Object.keys(COLOUR_PRESETS) as ColourPresetId[]).map((presetId) => (
            <HoldAction
              key={presetId}
              label={COLOUR_PRESETS[presetId].name}
              onActivate={() => applyColourPreset(presetId)}
              showInlineBadge={false}
              className={`app-btn ${colour.preset === presetId ? 'active' : ''}`}
            >
              {COLOUR_PRESETS[presetId].name}
            </HoldAction>
          ))}
        </div>
      </div>
    </section>
  );
};
