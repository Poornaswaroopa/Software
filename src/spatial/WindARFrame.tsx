import React from 'react';
import { AppIcon, CurveOSLogo, SysIcon } from '../components/Icons';
import { HoldAction } from '../interaction/HoldAction';
import { SportsWorkspace } from '../modes/SportsMode';
import { useOS } from '../state/OSContext';
import { ColourAdjustDisplay } from '../system/ColourAdjustDisplay';
import { Launcher } from '../system/Launcher';
import { PhysicalHomeButton } from '../system/PhysicalHomeButton';
import { WindowManager } from '../windows/WindowManager';
import { WINDAR_PHYSICAL_SPECS } from './displayConfig';

/**
 * Canonical WindAR Physical Spatial Display Architecture.
 * Preserves exact real-world ratios (@ ~1.0 m focus):
 *   - Main Display:              45 cm × 30 cm
 *   - Left Secondary Display:    30 cm × 10 cm (1 cm left separation gap)
 *   - Physical Home Button:       5 cm ×  2 cm
 *   - Colour Adjustment Display: 10 cm ×  2 cm
 */
export const WindARFrame: React.FC = () => {
  const {
    settings,
    layout,
    windows,
    focusedWindowId,
    focusWindow,
    quickSettingsOpen,
    setQuickSettingsOpen,
    openApp,
    setMode,
    updateSettings,
    capabilities,
    cameraStatus,
    liveCameraStream,
    nativeCameraActive,
  } = useOS();

  const isVR = settings.mode === 'vr';
  const isSports = settings.mode === 'sports';
  const isLiveCam = Boolean((liveCameraStream || nativeCameraActive) && settings.ar.backgroundId === 'live-camera');
  const visibleWindows = windows.filter((w) => !w.minimized);
  const openCount = visibleWindows.length;
  const hasVisibleWindow = openCount > 0;

  const shiftX = settings.mode === 'ar' ? settings.ar.placementOffsetCm.x * layout.pxPerCm * 0.5 : 0;
  const shiftY = settings.mode === 'ar' ? settings.ar.placementOffsetCm.y * layout.pxPerCm * 0.5 : 0;

  return (
    <main
      className={`windar-stage ${isVR ? 'vr-stage' : ''}`}
      aria-label="WindAR Spatial Workspace"
    >
      <div
        className={`windar-assembly ${isVR ? 'vr-assembly' : ''}`}
        style={{
          width: `${layout.totalWidthPx}px`,
          transform: `translate3d(${shiftX}px, ${shiftY}px, 0)`,
          ['--vr-curve' as string]: `${settings.vr.panelCurveDegrees}deg`,
        }}
      >
        <div className="windar-displays-row">
          {/* LEFT SECONDARY DISPLAY — Exact 30 cm × 10 cm */}
          <div
            className="display-frame-slot left-slot"
            style={{
              width: `${layout.leftSecondary.width}px`,
              marginTop: `${layout.secondaryVerticalOffsetPx}px`,
            }}
          >
            {settings.ar.showSpatialRuler && (
              <div className="spec-tag">
                <span className="spec-tag-pill">
                  AUX · {WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.widthCm}×
                  {WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.heightCm} cm
                </span>
                <span className="spec-tag-pill">
                  {layout.fov.leftHorizontalDeg.toFixed(1)}° FOV
                </span>
              </div>
            )}
            <aside
              id="left-secondary-display"
              className="windar-left-secondary optical-corners"
              style={{
                width: `${layout.leftSecondary.width}px`,
                height: `${layout.leftSecondary.height}px`,
              }}
              aria-label="WindAR Left Secondary Display (30 x 10 cm)"
            >
              <div className="secondary-header">
                <span>{isSports ? 'SPORTS HUD' : isVR ? 'VR WING' : 'AUX PANEL'}</span>
                <span className="mono">{layout.leftSecondary.width}×{layout.leftSecondary.height}px</span>
              </div>

              <div className="secondary-body">
                <div className="secondary-metric-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Mode</span>
                  <span className="mono" style={{ color: 'var(--accent-ice)' }}>
                    {settings.mode.toUpperCase()}
                  </span>
                </div>
                <div className="secondary-metric-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Input</span>
                  <span className="mono">
                    {capabilities.handTrackingHardware === 'webxr-capable' ? 'XR Ready' : 'Mouse Sim'}
                  </span>
                </div>
                <div className="secondary-metric-row">
                  <span style={{ color: 'var(--text-secondary)' }}>Radios</span>
                  <span className="mono">
                    {settings.controls.wifiEnabled ? 'Wi-Fi' : 'Off'} ·{' '}
                    {settings.controls.bluetoothEnabled ? 'BT' : 'Off'}
                  </span>
                </div>
              </div>

              <div className="secondary-actions">
                <HoldAction
                  label="Quick Settings"
                  onActivate={() => setQuickSettingsOpen(!quickSettingsOpen)}
                  showInlineBadge={false}
                  className={`secondary-mini-btn ${quickSettingsOpen ? 'active' : ''}`}
                >
                  <SysIcon.Sliders size={10} />
                  Quick
                </HoldAction>
                <HoldAction
                  label="Display Settings"
                  onActivate={() => openApp('settings')}
                  showInlineBadge={false}
                  className="secondary-mini-btn"
                >
                  <SysIcon.Settings size={10} />
                  Sys
                </HoldAction>
                <HoldAction
                  label={isSports ? 'Exit Sports' : 'Sports Mode'}
                  onActivate={() => setMode(isSports ? 'ar' : 'sports')}
                  showInlineBadge={false}
                  className={`secondary-mini-btn ${isSports ? 'active' : ''}`}
                >
                  <SysIcon.Sports size={10} />
                  {isSports ? 'AR' : 'Sport'}
                </HoldAction>
              </div>
            </aside>
          </div>

          {/* EXACT 1 CM SEPARATION GAP */}
          <div
            className="windar-gap-column"
            style={{
              width: `${layout.gapPx}px`,
              height: `${layout.mainDisplay.height}px`,
            }}
            aria-hidden="true"
          >
            {settings.ar.showSpatialRuler && (
              <div className="gap-ruler-anchor">
                <div className="gap-ruler-line" />
                <span className="gap-ruler-label">
                  {WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.gapToMainCm} cm
                </span>
              </div>
            )}
          </div>

          {/* MAIN DISPLAY — Exact 45 cm × 30 cm */}
          <div className="display-frame-slot main-slot" style={{ width: `${layout.mainDisplay.width}px` }}>
            {settings.ar.showSpatialRuler && (
              <div className="spec-tag">
                <span className="spec-tag-pill">
                  MAIN · {WINDAR_PHYSICAL_SPECS.mainDisplay.widthCm}×
                  {WINDAR_PHYSICAL_SPECS.mainDisplay.heightCm} cm @ {(settings.viewingDistanceCm / 100).toFixed(2)} m
                </span>
                <span className="spec-tag-pill">
                  FOV {layout.fov.mainHorizontalDeg.toFixed(1)}° × {layout.fov.mainVerticalDeg.toFixed(1)}°
                </span>
              </div>
            )}
            <section
              id="main-display"
              className="windar-main-display optical-corners"
              style={{
                width: `${layout.mainDisplay.width}px`,
                height: `${layout.mainDisplay.height}px`,
              }}
              aria-label="WindAR Main Display (45 x 30 cm)"
            >
              {isSports ? (
                <SportsWorkspace />
              ) : (
                <div className="home-workspace">
                  {/* Home Identity & Launcher fade cleanly out when a floating window is visible */}
                  <div className={`home-desktop-layer ${hasVisibleWindow ? 'obstructed' : ''}`}>
                    <div className="home-identity-bar">
                      <div className="home-title-group">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                          <CurveOSLogo size={24} />
                          <h1>CURVEOS</h1>
                        </div>
                        <p className="home-tagline">Your digital world, beyond the screen.</p>
                      </div>

                      <div className="home-mode-readout">
                        <span className={`source-honesty-dot ${isLiveCam ? 'live' : 'sim'}`} />
                        <span>
                          {isVR
                            ? isLiveCam
                              ? 'ANDROID XR PASSTHROUGH'
                              : 'VR SANCTUARY'
                            : isLiveCam
                              ? 'AR PASSTHROUGH'
                              : 'WINDAR SIM'}
                        </span>
                        <span style={{ opacity: 0.4 }}>|</span>
                        <span>HOLD 5.0s</span>
                      </div>
                    </div>

                    <Launcher />
                  </div>

                  {/* Bottom Status & Task Strip */}
                  <div className="home-bottom-hint">
                    <div className="running-task-strip">
                      {windows.length === 0 ? (
                        <span className="mono" style={{ fontSize: 9.5, opacity: 0.85 }}>
                          {isVR
                            ? `Curved Sanctuary · ${settings.vr.panelCurveDegrees}° Wing · ${openCount} open`
                            : `${cameraStatus} · Hold any icon 5s to launch`}
                        </span>
                      ) : (
                        windows.map((w) => (
                          <HoldAction
                            key={w.id}
                            label={`Focus ${w.title}`}
                            onActivate={() => focusWindow(w.id)}
                            showInlineBadge={false}
                            className={`task-chip ${focusedWindowId === w.id && !w.minimized ? 'active' : ''}`}
                          >
                            <AppIcon appId={w.appId} size={12} />
                            <span>{w.title}</span>
                          </HoldAction>
                        ))
                      )}
                    </div>

                    {settings.mode === 'ar' && settings.ar.showPlacementAnchor && (
                      <div style={{ display: 'flex', gap: 4 }}>
                        <HoldAction
                          label="Nudge Left"
                          onActivate={() =>
                            updateSettings((p) => ({
                              ...p,
                              ar: {
                                ...p.ar,
                                placementOffsetCm: {
                                  x: Math.max(-18, p.ar.placementOffsetCm.x - 4),
                                  y: p.ar.placementOffsetCm.y,
                                },
                              },
                            }))
                          }
                          showInlineBadge={false}
                          className="task-chip"
                        >
                          ←
                        </HoldAction>
                        <HoldAction
                          label="Nudge Right"
                          onActivate={() =>
                            updateSettings((p) => ({
                              ...p,
                              ar: {
                                ...p.ar,
                                placementOffsetCm: {
                                  x: Math.min(18, p.ar.placementOffsetCm.x + 4),
                                  y: p.ar.placementOffsetCm.y,
                                },
                              },
                            }))
                          }
                          showInlineBadge={false}
                          className="task-chip"
                        >
                          →
                        </HoldAction>
                      </div>
                    )}
                  </div>

                  {/* Floating Transparent Windows Layer inside Main Display */}
                  <WindowManager />
                </div>
              )}
            </section>
          </div>
        </div>

        {/* BOTTOM PHYSICAL CONTROLS ROW aligned centered beneath the 45×30 cm Main Display */}
        <div
          className="windar-bottom-row"
          style={{
            marginLeft: `${layout.leftSecondary.width + layout.gapPx}px`,
            width: `${layout.mainDisplay.width}px`,
            marginTop: `${layout.bottomRowGapPx}px`,
            gap: `${layout.bottomControlGapPx}px`,
          }}
        >
          <PhysicalHomeButton />
          <ColourAdjustDisplay />
        </div>
      </div>
    </main>
  );
};
