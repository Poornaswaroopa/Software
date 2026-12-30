import React from 'react';
import { SysIcon } from '../components/Icons';
import { soundEngine } from '../core/audio';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

export const QuickSettings: React.FC = () => {
  const {
    settings,
    updateSettings,
    setMode,
    quickSettingsOpen,
    setQuickSettingsOpen,
    setColourPanelOpen,
    setActiveSettingsSection,
    openApp,
    pushToast,
  } = useOS();

  if (!quickSettingsOpen) return null;

  const { controls, colour, mode } = settings;

  return (
    <aside
      id="quick-settings-panel"
      className="floating-panel quick-settings-panel optical-corners"
      aria-label="CURVEOS Quick Settings"
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div>
          <div className="display-font" style={{ fontSize: 13, fontWeight: 600, letterSpacing: '0.06em' }}>
            Quick Settings
          </div>
          <div className="mono" style={{ fontSize: 9, color: 'var(--accent-amber)' }}>
            Radios simulated in web runtime
          </div>
        </div>
        <HoldAction
          label="Close Quick Settings"
          onActivate={() => setQuickSettingsOpen(false)}
          showInlineBadge={false}
          className="win-ctrl-btn close"
        >
          <SysIcon.Close size={11} />
        </HoldAction>
      </div>

      {/* Radio Toggles */}
      <div className="qs-grid">
        <HoldAction
          label={controls.wifiEnabled ? 'Disable Wi-Fi' : 'Enable Wi-Fi'}
          onActivate={() => {
            updateSettings((p) => ({
              ...p,
              controls: { ...p.controls, wifiEnabled: !p.controls.wifiEnabled },
            }));
            pushToast(`Wi-Fi ${!controls.wifiEnabled ? 'On' : 'Off'} (Simulated)`, 'Host OS radio unchanged.', 'info');
          }}
          showInlineBadge={false}
          className={`qs-tile ${controls.wifiEnabled ? 'active' : ''}`}
        >
          <SysIcon.Wifi size={15} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 500 }}>Wi-Fi</div>
            <div className="mono" style={{ fontSize: 8.5, color: 'var(--text-muted)' }}>
              {controls.wifiEnabled ? 'Connected*' : 'Off*'}
            </div>
          </div>
        </HoldAction>

        <HoldAction
          label={controls.bluetoothEnabled ? 'Disable Bluetooth' : 'Enable Bluetooth'}
          onActivate={() => {
            updateSettings((p) => ({
              ...p,
              controls: { ...p.controls, bluetoothEnabled: !p.controls.bluetoothEnabled },
            }));
            pushToast(`Bluetooth ${!controls.bluetoothEnabled ? 'On' : 'Off'} (Simulated)`, 'Host OS adapter unchanged.', 'info');
          }}
          showInlineBadge={false}
          className={`qs-tile ${controls.bluetoothEnabled ? 'active' : ''}`}
        >
          <SysIcon.Bluetooth size={15} />
          <div>
            <div style={{ fontSize: 11, fontWeight: 500 }}>Bluetooth</div>
            <div className="mono" style={{ fontSize: 8.5, color: 'var(--text-muted)' }}>
              {controls.bluetoothEnabled ? '1 Paired*' : 'Off*'}
            </div>
          </div>
        </HoldAction>
      </div>

      {/* Spatial Experience Mode Switcher */}
      <div className="section-label">Spatial Mode</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, marginBottom: 10 }}>
        <HoldAction
          label="AR Mode"
          onActivate={() => setMode('ar')}
          showInlineBadge={false}
          className={`app-btn ${mode === 'ar' ? 'active' : ''}`}
        >
          <SysIcon.AR size={12} /> AR
        </HoldAction>
        <HoldAction
          label="VR Mode"
          onActivate={() => setMode('vr')}
          showInlineBadge={false}
          className={`app-btn ${mode === 'vr' ? 'active' : ''}`}
        >
          <SysIcon.VR size={12} /> VR
        </HoldAction>
        <HoldAction
          label="Sports Mode"
          onActivate={() => setMode('sports')}
          showInlineBadge={false}
          className={`app-btn ${mode === 'sports' ? 'active' : ''}`}
        >
          <SysIcon.Sports size={12} /> Sport
        </HoldAction>
      </div>

      {/* Live Optical Brightness */}
      <div className="qs-slider-row">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <SysIcon.Sun size={12} /> Brightness
          </span>
          <span className="mono">{colour.brightness}%</span>
        </div>
        <input
          type="range"
          min={40}
          max={130}
          value={colour.brightness}
          className="curve-slider"
          aria-label="Display brightness"
          onChange={(e) =>
            updateSettings((p) => ({
              ...p,
              colour: { ...p.colour, brightness: Number(e.target.value) },
            }))
          }
        />
      </div>

      {/* Sound Controls */}
      <div className="qs-slider-row">
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <SysIcon.Volume size={12} muted={controls.soundMuted} /> Audio Gain
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="mono">{controls.soundMuted ? 'MUTED' : `${controls.soundVolume}%`}</span>
            <button
              type="button"
              className="mono"
              style={{ fontSize: 9, color: 'var(--accent-ice)' }}
              onClick={() => {
                updateSettings((p) => ({
                  ...p,
                  controls: { ...p.controls, soundMuted: !p.controls.soundMuted },
                }));
                soundEngine.playTone(540, 0.06, 0.04);
              }}
            >
              {controls.soundMuted ? 'Unmute' : 'Mute'}
            </button>
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={controls.soundVolume}
          className="curve-slider"
          aria-label="Sound volume"
          onChange={(e) =>
            updateSettings((p) => ({
              ...p,
              controls: { ...p.controls, soundVolume: Number(e.target.value), soundMuted: false },
            }))
          }
        />
      </div>

      {/* Colour Adjustment & Full System Settings shortcuts */}
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <HoldAction
          label="Colour Adjust"
          onActivate={() => {
            setQuickSettingsOpen(false);
            setColourPanelOpen(true);
          }}
          showInlineBadge={false}
          className="app-btn"
          style={{ flex: 1 }}
        >
          <SysIcon.Sliders size={11} /> Colour (10×2)
        </HoldAction>
        <HoldAction
          label="System Settings"
          onActivate={() => {
            setActiveSettingsSection('display');
            openApp('settings');
          }}
          showInlineBadge={false}
          className="app-btn primary"
          style={{ flex: 1 }}
        >
          <SysIcon.Settings size={11} /> Settings
        </HoldAction>
      </div>
    </aside>
  );
};
