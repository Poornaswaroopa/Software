import React, { useEffect, useState } from 'react';
import { CurveOSLogo, SysIcon } from './components/Icons';
import { HoldAction } from './interaction/HoldAction';
import { HoldEngineProvider } from './interaction/HoldEngine';
import { ARModeBackdrop, ARPlacementOverlay } from './modes/ARMode';
import { VRModeBackdrop } from './modes/VRMode';
import { buildOpticalFilterStyle, getOpticalTintOverlay } from './spatial/displayConfig';
import { WindARFrame } from './spatial/WindARFrame';
import { OSProvider, useOS } from './state/OSContext';
import { BootSplash } from './system/BootSplash';
import { ColourAdjustPopover } from './system/ColourAdjustDisplay';
import { QuickSettings } from './system/QuickSettings';

const TopSystemBar: React.FC = () => {
  const {
    settings,
    setMode,
    quickSettingsOpen,
    setQuickSettingsOpen,
    setColourPanelOpen,
    openApp,
    liveCameraStream,
    nativeCameraActive,
  } = useOS();

  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const isLive = Boolean((liveCameraStream || nativeCameraActive) && settings.ar.backgroundId === 'live-camera' && settings.mode === 'ar');

  return (
    <header className="curveos-topbar" aria-label="CURVEOS System Status Bar">
      {/* Left Identity Cluster */}
      <div className="topbar-cluster">
        <div className="topbar-brand">
          <CurveOSLogo size={17} />
          <span className="topbar-brand-word">CURVEOS</span>
        </div>
        <span className="topbar-sep hide-sm" />
        <span className="topbar-tag">WindAR</span>
        <span className="topbar-sep hide-sm" />
        <span
          className="topbar-tag"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          title={isLive ? 'Live device camera feed active' : 'Simulated environment active'}
        >
          <span className={`source-honesty-dot ${isLive ? 'live' : 'sim'}`} />
          {settings.mode === 'vr' ? 'VR Sim' : isLive ? 'Cam Live' : 'AR Sim'}
        </span>
      </div>

      {/* Center Spatial Mode Switcher (AR / VR / Sports) */}
      <nav className="topbar-cluster" aria-label="Spatial Mode Switcher">
        <HoldAction
          id="mode-btn-ar"
          label="AR Mode"
          onActivate={() => setMode('ar')}
          showInlineBadge={false}
          className={`topbar-pill-btn ${settings.mode === 'ar' ? 'active' : ''}`}
        >
          <SysIcon.AR size={12} /> AR
        </HoldAction>
        <HoldAction
          id="mode-btn-vr"
          label="VR Mode"
          onActivate={() => setMode('vr')}
          showInlineBadge={false}
          className={`topbar-pill-btn ${settings.mode === 'vr' ? 'active' : ''}`}
        >
          <SysIcon.VR size={12} /> VR
        </HoldAction>
        <HoldAction
          id="mode-btn-sports"
          label="Sports Mode"
          onActivate={() => setMode('sports')}
          showInlineBadge={false}
          className={`topbar-pill-btn ${settings.mode === 'sports' ? 'active' : ''}`}
        >
          <SysIcon.Sports size={12} /> Sports
        </HoldAction>
      </nav>

      {/* Right Status & Quick Controls */}
      <div className="topbar-cluster">
        <span className="topbar-tag" title="Forefinger interaction mode">
          <SysIcon.Hand size={11} />
        </span>
        <span className="topbar-tag" title={settings.controls.wifiEnabled ? 'Wi-Fi Simulated On' : 'Wi-Fi Off'}>
          <SysIcon.Wifi size={12} />
        </span>
        <span className="topbar-tag" title={settings.controls.bluetoothEnabled ? 'Bluetooth Simulated On' : 'BT Off'}>
          <SysIcon.Bluetooth size={12} />
        </span>
        <HoldAction
          id="topbar-quick-settings"
          label="Quick Settings"
          onActivate={() => {
            setColourPanelOpen(false);
            setQuickSettingsOpen(!quickSettingsOpen);
          }}
          showInlineBadge={false}
          className={`topbar-icon-btn ${quickSettingsOpen ? 'active' : ''}`}
        >
          <SysIcon.Sliders size={13} />
        </HoldAction>
        <HoldAction
          id="topbar-settings"
          label="Settings"
          onActivate={() => openApp('settings')}
          showInlineBadge={false}
          className="topbar-icon-btn"
        >
          <SysIcon.Settings size={13} />
        </HoldAction>
        <span className="topbar-sep hide-sm" />
        <span className="topbar-clock">{clock}</span>
      </div>
    </header>
  );
};

const ToastStack: React.FC = () => {
  const { toasts } = useOS();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast-item ${t.tone}`}>
          <div className="toast-title">{t.title}</div>
          {t.detail && <div className="toast-detail">{t.detail}</div>}
        </div>
      ))}
    </div>
  );
};

const CurveOSShell: React.FC = () => {
  const { settings, nativeCameraActive } = useOS();
  const [booted, setBooted] = useState(!settings.showBootSplash);

  const opticalFilter = buildOpticalFilterStyle(settings.colour);
  const tintOverlay = getOpticalTintOverlay(settings.colour);
  const isNativeCamOn = Boolean(
    nativeCameraActive &&
      (settings.mode === 'ar' ||
        settings.mode === 'sports' ||
        (settings.mode === 'vr' && settings.vr.passthroughMode !== 'immersive' && settings.vr.environmentDimmer < 100)),
  );

  return (
    <div
      className="curveos-shell custom-cursor-active"
      data-mode={settings.mode}
      data-polarity={settings.ar.surfacePolarity}
      data-native-camera={isNativeCamOn ? 'true' : 'false'}
      data-gyro={settings.vr.gyroAnchoring ? 'true' : 'false'}
    >
      <div className="curveos-optics-layer" style={{ filter: isNativeCamOn ? 'none' : opticalFilter }}>
        <div style={{ opacity: settings.mode === 'vr' ? 0 : 1, transition: 'opacity 320ms ease', pointerEvents: 'none' }}>
          <ARModeBackdrop />
        </div>
        <div style={{ opacity: settings.mode === 'vr' ? 1 : 0, transition: 'opacity 320ms ease', pointerEvents: 'none' }}>
          <VRModeBackdrop />
        </div>
        <div className="curveos-tint-overlay" style={{ backgroundColor: tintOverlay }} />

        <TopSystemBar />
        <WindARFrame />
        <ARPlacementOverlay />
        <QuickSettings />
        <ColourAdjustPopover />
        <ToastStack />
      </div>

      {!booted && <BootSplash onDone={() => setBooted(true)} />}
    </div>
  );
};

export function App() {
  return (
    <OSProvider>
      <HoldEngineProvider>
        <CurveOSShell />
      </HoldEngineProvider>
    </OSProvider>
  );
}

export default App;
