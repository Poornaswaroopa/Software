import React, { useMemo, useRef, useState } from 'react';
import { getPartitionMeasuredBytes } from './vfs';
import { APP_REGISTRY, CORE_APP_IDS } from './registry';
import { soundEngine } from '../core/audio';
import {
  CURVEOS_CODENAME,
  CURVEOS_VERSION,
  formatBytes,
  kernelBus,
  TARGET_ROM_GB,
  TARGET_ROM_PARTITIONS,
} from '../core/kernel';
import { measurePersistedConfigBytes } from '../core/storage';
import type { ColourPresetId, RenderQuality, SecondaryAlign, SettingsSection, SurfacePolarity } from '../core/types';
import { isAndroidNative, openAndroidSystemPanel } from '../hal/androidBridge';
import { probeXRMode } from '../hal/xrSession';
import { HoldAction } from '../interaction/HoldAction';
import { COLOUR_PRESETS, WINDAR_PHYSICAL_SPECS } from '../spatial/displayConfig';
import { useOS } from '../state/OSContext';

const NAV_ITEMS: Array<{ id: SettingsSection; label: string }> = [
  { id: 'display', label: 'Display' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'bluetooth', label: 'Bluetooth' },
  { id: 'sound', label: 'Sound' },
  { id: 'apps', label: 'Applications' },
  { id: 'storage', label: 'Storage (16 GB)' },
  { id: 'ar', label: 'AR Settings' },
  { id: 'vr', label: 'VR Settings' },
  { id: 'interaction', label: 'Interaction' },
  { id: 'system', label: 'System Info' },
];

const PARTITION_COLORS: Record<string, string> = {
  system: '#6da8d6',
  apps: '#8ce0f0',
  user: '#7cd6a8',
  config: '#f0c27b',
  cache: '#c2b59b',
  packages: '#8ca0b4',
};

export const SettingsApp: React.FC = () => {
  const {
    settings,
    layout,
    capabilities,
    nativeDevice,
    nativeCameraActive,
    vfsNodes,
    storeItems,
    activeSettingsSection,
    setActiveSettingsSection,
    updateSettings,
    applyColourPreset,
    openApp,
    enableLiveCamera,
    disableLiveCamera,
    flipCamera,
    cameraFacing,
    handTrackingActive,
    handDetected,
    handStatus,
    enableHandTracking,
    disableHandTracking,
    recenterSpatial,
    liveCameraStream,
    setDeviceOrientation,
    toggleStoreInstall,
    resetPrototypeData,
    pushToast,
  } = useOS();

  const [xrProbeMessage, setXrProbeMessage] = useState<string | null>(null);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);

  const partitionMeasured = useMemo(() => getPartitionMeasuredBytes(vfsNodes), [vfsNodes]);
  const configBytes = useMemo(() => measurePersistedConfigBytes(), [settings, vfsNodes, storeItems]);
  const totalMeasuredPrototypeBytes = useMemo(
    () =>
      Object.values(partitionMeasured).reduce((a, b) => a + b, 0) + configBytes,
    [partitionMeasured, configBytes],
  );
  const simulatedAppsInstalledMb = useMemo(
    () => storeItems.filter((i) => i.installed).reduce((a, i) => a + i.sizeMb, 0),
    [storeItems],
  );

  const handleCustomBg = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        disableLiveCamera();
        updateSettings((p) => ({
          ...p,
          ar: { ...p.ar, backgroundId: 'custom', customBackgroundUrl: reader.result as string },
        }));
        pushToast('Custom AR Background Loaded', file.name, 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="app-root">
      <div className="settings-layout">
        <nav className="settings-nav" aria-label="CURVEOS Settings Categories">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`settings-nav-btn ${activeSettingsSection === item.id ? 'active' : ''}`}
              onClick={() => setActiveSettingsSection(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="app-body-scroll">
          {activeSettingsSection === 'display' && (
            <div>
              <div className="section-label">WindAR Physical Display Geometry</div>
              <div className="card-surface mono" style={{ fontSize: 10, marginBottom: 10, lineHeight: 1.6 }}>
                <div>
                  Main Display: {WINDAR_PHYSICAL_SPECS.mainDisplay.widthCm} × {WINDAR_PHYSICAL_SPECS.mainDisplay.heightCm} cm ({layout.mainDisplay.width}×{layout.mainDisplay.height} px · {layout.fov.mainHorizontalDeg.toFixed(1)}° × {layout.fov.mainVerticalDeg.toFixed(1)}°)
                </div>
                <div>
                  Left Secondary: {WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.widthCm} × {WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.heightCm} cm · Gap: {WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.gapToMainCm} cm
                </div>
                <div>
                  Home Button: {WINDAR_PHYSICAL_SPECS.homeButton.widthCm} × {WINDAR_PHYSICAL_SPECS.homeButton.heightCm} cm · Colour Display: {WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.widthCm} × {WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.heightCm} cm
                </div>
                <div>Scale: {layout.pxPerCm.toFixed(2)} px/cm @ {(settings.viewingDistanceCm / 100).toFixed(2)} m · Blur effects: DISABLED</div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Display Scale</div>
                  <div className="setting-desc">Scales WindAR uniformly while keeping exact cm proportions.</div>
                </div>
                <div style={{ width: 120, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min={0.78}
                    max={1.12}
                    step={0.02}
                    value={settings.displayScale}
                    className="curve-slider"
                    onChange={(e) => updateSettings((p) => ({ ...p, displayScale: Number(e.target.value) }))}
                  />
                  <span className="mono" style={{ fontSize: 9.5 }}>{Math.round(settings.displayScale * 100)}%</span>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Left Secondary Alignment</div>
                  <div className="setting-desc">Always maintains the 1 cm gap on the left edge.</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['top', 'center', 'bottom'] as SecondaryAlign[]).map((a) => (
                    <button
                      key={a}
                      type="button"
                      className={`app-btn ${settings.secondaryAlign === a ? 'active' : ''}`}
                      style={{ height: 22, fontSize: 9.5, textTransform: 'capitalize' }}
                      onClick={() => updateSettings((p) => ({ ...p, secondaryAlign: a }))}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Optical Surface Polarity</div>
                  <div className="setting-desc">Transparent contrast tinting (zero blur everywhere).</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {([
                    ['tinted-waveguide', 'Tinted'],
                    ['clear-optical', 'Clear'],
                    ['high-contrast', 'High'],
                  ] as Array<[SurfacePolarity, string]>).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`app-btn ${settings.ar.surfacePolarity === val ? 'active' : ''}`}
                      style={{ height: 22, fontSize: 9.5 }}
                      onClick={() => updateSettings((p) => ({ ...p, ar: { ...p.ar, surfacePolarity: val } }))}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Rendering Quality</div>
                  <div className="setting-desc">Lower parallax and overhead on battery/embedded headsets.</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['performance', 'balanced', 'high'] as RenderQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`app-btn ${settings.renderQuality === q ? 'active' : ''}`}
                      style={{ height: 22, fontSize: 9.5, textTransform: 'capitalize' }}
                      onClick={() => updateSettings((p) => ({ ...p, renderQuality: q }))}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Show Physical Spec Rulers</div>
                  <div className="setting-desc">Overlay cm dimensions, 1 cm gap marker, and FOV tags.</div>
                </div>
                <button
                  type="button"
                  className={`app-btn ${settings.ar.showSpatialRuler ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      ar: { ...p.ar, showSpatialRuler: !p.ar.showSpatialRuler },
                    }))
                  }
                >
                  {settings.ar.showSpatialRuler ? 'Visible' : 'Hidden'}
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Screen Orientation (Android)</div>
                  <div className="setting-desc">
                    {nativeDevice ? `Active: ${nativeDevice.orientation}` : 'Controls Activity orientation on CURVEOS APK.'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['landscape', 'sensor', 'portrait'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      className={`app-btn ${nativeDevice?.orientation === o ? 'active' : ''}`}
                      style={{ height: 22, fontSize: 9.5, textTransform: 'capitalize' }}
                      onClick={() => setDeviceOrientation(o)}
                    >
                      {o === 'sensor' ? 'Auto' : o}
                    </button>
                  ))}
                </div>
              </div>

              <div className="section-label" style={{ marginTop: 10 }}>Colour Presets</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {(Object.keys(COLOUR_PRESETS) as ColourPresetId[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`app-btn ${settings.colour.preset === preset ? 'active' : ''}`}
                    onClick={() => applyColourPreset(preset)}
                  >
                    {COLOUR_PRESETS[preset].name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSettingsSection === 'wifi' && (
            <div>
              <div className="app-banner info" style={{ marginBottom: 8, borderRadius: 6 }}>
                <span>
                  {nativeDevice
                    ? `Android Network: ${nativeDevice.networkTransport} · Wi-Fi ${nativeDevice.wifiEnabled ? 'On' : 'Off'}. Android 10+ requires Settings Panel for radio changes.`
                    : `Simulated radio toggle. Host browser reports online: ${capabilities.networkOnline ? 'YES' : 'NO'}.`}
                </span>
                {isAndroidNative() && (
                  <button
                    type="button"
                    className="app-btn primary"
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => openAndroidSystemPanel('wifi')}
                  >
                    Android Wi-Fi
                  </button>
                )}
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Wi-Fi Radio (Simulated)</div>
                  <div className="setting-desc">{settings.controls.wifiEnabled ? settings.controls.wifiNetwork : 'Disconnected'}</div>
                </div>
                <HoldAction
                  label="Toggle Wi-Fi"
                  onActivate={() =>
                    updateSettings((p) => ({
                      ...p,
                      controls: { ...p.controls, wifiEnabled: !p.controls.wifiEnabled },
                    }))
                  }
                  showInlineBadge={false}
                  className={`app-btn ${settings.controls.wifiEnabled ? 'active' : ''}`}
                >
                  {settings.controls.wifiEnabled ? 'Enabled*' : 'Disabled*'}
                </HoldAction>
              </div>
              {['WindAR-Studio-5G (Simulated)', 'Lab-OpenXR-Mesh (Simulated)', 'Mobile-Hotspot (Simulated)'].map((ssid) => (
                <div key={ssid} className="setting-row">
                  <span style={{ fontSize: 11 }}>{ssid}</span>
                  <button
                    type="button"
                    className={`app-btn ${settings.controls.wifiNetwork === ssid && settings.controls.wifiEnabled ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() =>
                      updateSettings((p) => ({
                        ...p,
                        controls: { ...p.controls, wifiEnabled: true, wifiNetwork: ssid },
                      }))
                    }
                  >
                    {settings.controls.wifiNetwork === ssid && settings.controls.wifiEnabled ? 'Active' : 'Select'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeSettingsSection === 'bluetooth' && (
            <div>
              <div className="app-banner" style={{ marginBottom: 8, borderRadius: 6 }}>
                <span>
                  {nativeDevice
                    ? `Android Bluetooth: ${nativeDevice.bluetoothSupported ? (nativeDevice.bluetoothEnabled ? 'Enabled' : 'Disabled') : 'Unsupported'}.`
                    : `Simulated BT state. Web Bluetooth API detected: ${capabilities.bluetoothApiAvailable ? 'YES' : 'NO'}.`}
                </span>
                {isAndroidNative() && (
                  <button
                    type="button"
                    className="app-btn primary"
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => openAndroidSystemPanel('bluetooth')}
                  >
                    Android BT
                  </button>
                )}
              </div>
              <div className="setting-row">
                <div className="setting-title">Bluetooth Adapter (Simulated)</div>
                <HoldAction
                  label="Toggle Bluetooth"
                  onActivate={() =>
                    updateSettings((p) => ({
                      ...p,
                      controls: { ...p.controls, bluetoothEnabled: !p.controls.bluetoothEnabled },
                    }))
                  }
                  showInlineBadge={false}
                  className={`app-btn ${settings.controls.bluetoothEnabled ? 'active' : ''}`}
                >
                  {settings.controls.bluetoothEnabled ? 'Enabled*' : 'Disabled*'}
                </HoldAction>
              </div>
              {settings.controls.bluetoothDevices.map((dev) => (
                <div key={dev.id} className="setting-row">
                  <div>
                    <div className="setting-title">{dev.name}</div>
                    <div className="setting-desc">{dev.type} · {dev.connected ? 'Connected (Simulated)' : 'Paired'}</div>
                  </div>
                  <button
                    type="button"
                    className={`app-btn ${dev.connected && settings.controls.bluetoothEnabled ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    disabled={!settings.controls.bluetoothEnabled}
                    onClick={() =>
                      updateSettings((p) => ({
                        ...p,
                        controls: {
                          ...p.controls,
                          bluetoothDevices: p.controls.bluetoothDevices.map((d) =>
                            d.id === dev.id ? { ...d, connected: !d.connected } : d,
                          ),
                        },
                      }))
                    }
                  >
                    {dev.connected ? 'Disconnect' : 'Connect'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeSettingsSection === 'sound' && (
            <div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Synthesized Spatial Audio Gain</div>
                  <div className="setting-desc">Applies to CURVEOS Web Audio ticks and chimes.</div>
                </div>
                <div style={{ width: 130, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.controls.soundVolume}
                    className="curve-slider"
                    onChange={(e) =>
                      updateSettings((p) => ({
                        ...p,
                        controls: { ...p.controls, soundVolume: Number(e.target.value), soundMuted: false },
                      }))
                    }
                  />
                  <span className="mono" style={{ fontSize: 9.5 }}>{settings.controls.soundVolume}%</span>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Hold Interaction Audio Cues</div>
                  <div className="setting-desc">Soft 1s tick milestones during the 5-second hold.</div>
                </div>
                <button
                  type="button"
                  className={`app-btn ${settings.interaction.audioFeedback ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      interaction: { ...p.interaction, audioFeedback: !p.interaction.audioFeedback },
                    }))
                  }
                >
                  {settings.interaction.audioFeedback ? 'On' : 'Off'}
                </button>
              </div>
              <div className="setting-row">
                <div className="setting-title">Test Acoustic Feedback</div>
                <button
                  type="button"
                  className="app-btn primary"
                  onClick={() => {
                    soundEngine.configure(true, settings.controls.soundVolume, false);
                    soundEngine.holdActivate();
                  }}
                >
                  Play Chime
                </button>
              </div>
            </div>
          )}

          {activeSettingsSection === 'apps' && (
            <div>
              <div className="section-label">Core WindAR Applications (7)</div>
              {CORE_APP_IDS.map((id) => {
                const app = APP_REGISTRY[id];
                return (
                  <div key={id} className="setting-row">
                    <div>
                      <div className="setting-title">{app.name}</div>
                      <div className="setting-desc">{app.integrationNote}</div>
                    </div>
                    <HoldAction
                      label={`Open ${app.name}`}
                      onActivate={() => openApp(id)}
                      showInlineBadge={false}
                      className="app-btn primary"
                      style={{ height: 22, fontSize: 9.5 }}
                    >
                      Launch
                    </HoldAction>
                  </div>
                );
              })}

              <div className="section-label" style={{ marginTop: 10 }}>Simulated Store Packages</div>
              {storeItems.filter((i) => !i.isCorePreinstalled).map((item) => (
                <div key={item.id} className="setting-row">
                  <div>
                    <div className="setting-title">{item.name} ({item.sizeMb} MB)</div>
                    <div className="setting-desc">{item.installed ? 'Simulated install active' : 'Not installed'}</div>
                  </div>
                  <button
                    type="button"
                    className={`app-btn ${item.installed ? 'danger' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => toggleStoreInstall(item.id)}
                  >
                    {item.installed ? 'Remove*' : 'Install*'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {activeSettingsSection === 'storage' && (
            <div>
              <div className="app-banner info" style={{ marginBottom: 10, borderRadius: 6 }}>
                <span>
                  16 GB ROM = target native hardware budget. Prototype measured VFS + config ={' '}
                  <strong>{formatBytes(totalMeasuredPrototypeBytes)}</strong>. Run <code>npm run audit:storage</code> for build size.
                </span>
              </div>

              <div className="section-label">Target 16 GB ROM Partition Budget</div>
              <div className="storage-bar-track" style={{ marginBottom: 10 }}>
                {TARGET_ROM_PARTITIONS.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      width: `${(p.allocatedGb / TARGET_ROM_GB) * 100}%`,
                      background: PARTITION_COLORS[p.id],
                      height: '100%',
                    }}
                    title={`${p.label}: ${p.allocatedGb} GB`}
                  />
                ))}
              </div>

              {TARGET_ROM_PARTITIONS.map((p) => (
                <div key={p.id} className="setting-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 2, background: PARTITION_COLORS[p.id], flexShrink: 0 }} />
                    <div>
                      <div className="setting-title">
                        {p.label} <span className="mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>({p.mountPath})</span>
                      </div>
                      <div className="setting-desc">{p.description}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div className="mono" style={{ fontSize: 10.5 }}>{p.allocatedGb.toFixed(1)} GB target</div>
                    <div className="mono" style={{ fontSize: 9, color: 'var(--text-muted)' }}>
                      {p.id === 'apps'
                        ? `${simulatedAppsInstalledMb} MB sim`
                        : p.id === 'config'
                          ? formatBytes(configBytes + partitionMeasured.config)
                          : formatBytes(partitionMeasured[p.id])}
                    </div>
                  </div>
                </div>
              ))}

              {nativeDevice && (
                <div className="card-surface mono" style={{ fontSize: 9.5, color: 'var(--accent-ice)', marginTop: 8 }}>
                  Android Device Storage (StatFs): {formatBytes(nativeDevice.storageUsedBytes)} used /{' '}
                  {formatBytes(nativeDevice.storageTotalBytes)} total ({formatBytes(nativeDevice.storageFreeBytes)} free)
                </div>
              )}

              {capabilities.browserStorageQuotaBytes !== null && (
                <div className="card-surface mono" style={{ fontSize: 9.5, color: 'var(--text-secondary)', marginTop: 8 }}>
                  Web Storage Quota: {formatBytes(capabilities.browserStorageQuotaBytes)} · Used: {formatBytes(capabilities.browserStorageUsedBytes ?? 0)}
                </div>
              )}
            </div>
          )}

          {activeSettingsSection === 'ar' && (
            <div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">AR Camera Background Source</div>
                  <div className="setting-desc">Simulated scenes are never disguised as live tracking.</div>
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className={`app-btn ${settings.ar.backgroundId === 'studio' ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => {
                      disableLiveCamera();
                      updateSettings((p) => ({ ...p, ar: { ...p.ar, backgroundId: 'studio' } }));
                    }}
                  >
                    Studio
                  </button>
                  <button
                    type="button"
                    className={`app-btn ${settings.ar.backgroundId === 'terrace' ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => {
                      disableLiveCamera();
                      updateSettings((p) => ({ ...p, ar: { ...p.ar, backgroundId: 'terrace' } }));
                    }}
                  >
                    Terrace
                  </button>
                  <input
                    ref={bgUploadRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleCustomBg(f);
                    }}
                  />
                  <button type="button" className="app-btn" style={{ height: 22, fontSize: 9.5 }} onClick={() => bgUploadRef.current?.click()}>
                    Upload Scene
                  </button>
                  <button
                    type="button"
                    className={`app-btn ${liveCameraStream || nativeCameraActive ? 'active' : 'primary'}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => (liveCameraStream || nativeCameraActive ? disableLiveCamera() : void enableLiveCamera())}
                  >
                    {liveCameraStream || nativeCameraActive ? 'Stop Camera' : 'Live Camera'}
                  </button>
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">Spatial Placement Anchor</div>
                  <div className="setting-desc">Expose left/right nudge controls to reposition WindAR.</div>
                </div>
                <button
                  type="button"
                  className={`app-btn ${settings.ar.showPlacementAnchor ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      ar: { ...p.ar, showPlacementAnchor: !p.ar.showPlacementAnchor },
                    }))
                  }
                >
                  {settings.ar.showPlacementAnchor ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-title">WebXR AR Capability Check</div>
                  <div className="setting-desc">{xrProbeMessage ?? 'Query runtime for immersive-ar support.'}</div>
                </div>
                <button
                  type="button"
                  className="app-btn"
                  onClick={() => void probeXRMode('immersive-ar').then((r) => setXrProbeMessage(r.status))}
                >
                  Probe AR
                </button>
              </div>
            </div>
          )}

          {activeSettingsSection === 'vr' && (
            <div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">VR Camera View (Android XR Style)</div>
                  <div className="setting-desc">Keep live rear/front camera visible behind curved 3D panels.</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {(['passthrough', 'blended', 'immersive'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`app-btn ${settings.vr.passthroughMode === m ? 'active' : ''}`}
                      style={{ height: 22, fontSize: 9.5, textTransform: 'capitalize' }}
                      onClick={() => {
                        updateSettings((p) => ({
                          ...p,
                          vr: {
                            ...p.vr,
                            passthroughMode: m,
                            environmentDimmer: m === 'passthrough' ? 0 : m === 'immersive' ? 100 : 28,
                          },
                        }));
                        if (m !== 'immersive' && !nativeCameraActive && !liveCameraStream) {
                          void enableLiveCamera();
                        }
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Environment Dimmer</div>
                  <div className="setting-desc">0% = full live camera · 100% = full Sanctuary horizon.</div>
                </div>
                <div style={{ width: 120, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.vr.environmentDimmer}
                    className="curve-slider"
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
                  <span className="mono" style={{ fontSize: 9.5 }}>{settings.vr.environmentDimmer}%</span>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Gyroscope Spatial Anchoring</div>
                  <div className="setting-desc">3-DoF rotation vector shifts curved panels as you move your phone.</div>
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                  <button
                    type="button"
                    className={`app-btn ${settings.vr.gyroAnchoring ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => updateSettings((p) => ({ ...p, vr: { ...p.vr, gyroAnchoring: !p.vr.gyroAnchoring } }))}
                  >
                    {settings.vr.gyroAnchoring ? 'On' : 'Off'}
                  </button>
                  <button type="button" className="app-btn" style={{ height: 22, fontSize: 9.5 }} onClick={recenterSpatial}>
                    Recenter
                  </button>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">VR Horizon Sanctuary</div>
                  <div className="setting-desc">Select backdrop blended behind dimmed/immersive VR.</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className={`app-btn ${settings.vr.ambientHorizon === 'sanctuary-dusk' ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => updateSettings((p) => ({ ...p, vr: { ...p.vr, ambientHorizon: 'sanctuary-dusk' } }))}
                  >
                    Sanctuary
                  </button>
                  <button
                    type="button"
                    className={`app-btn ${settings.vr.ambientHorizon === 'slate-horizon' ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => updateSettings((p) => ({ ...p, vr: { ...p.vr, ambientHorizon: 'slate-horizon' } }))}
                  >
                    Minimal Slate
                  </button>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Left Wing Curve Angle</div>
                  <div className="setting-desc">Angled wrap-around geometry unique to VR Mode.</div>
                </div>
                <div style={{ width: 120, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="range"
                    min={8}
                    max={26}
                    value={settings.vr.panelCurveDegrees}
                    className="curve-slider"
                    onChange={(e) => updateSettings((p) => ({ ...p, vr: { ...p.vr, panelCurveDegrees: Number(e.target.value) } }))}
                  />
                  <span className="mono" style={{ fontSize: 9.5 }}>{settings.vr.panelCurveDegrees}°</span>
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">WebXR VR Capability Check</div>
                  <div className="setting-desc">{xrProbeMessage ?? 'Query runtime for immersive-vr support.'}</div>
                </div>
                <button
                  type="button"
                  className="app-btn"
                  onClick={() => void probeXRMode('immersive-vr').then((r) => setXrProbeMessage(r.status))}
                >
                  Probe VR
                </button>
              </div>
            </div>
          )}

          {activeSettingsSection === 'interaction' && (
            <div>
              <div className="app-banner info" style={{ marginBottom: 8, borderRadius: 6 }}>
                <span>Mandatory 5.0s Hold Duration is locked. Point index finger to dwell 5s; pinch thumb+index to drag/scroll/slide.</span>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">On-Device Hand Tracking (MediaPipe)</div>
                  <div className="setting-desc">
                    {handTrackingActive
                      ? `${handDetected ? 'Hand detected' : 'Scanning…'} · ${handStatus}`
                      : isAndroidNative()
                        ? 'Bundled offline hand_landmarker.task ready (Rear/Front Camera2).'
                        : 'Requires CURVEOS.apk on Android for native MediaPipe tracking.'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className={`app-btn ${handTrackingActive ? 'active' : 'primary'}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => (handTrackingActive ? disableHandTracking() : enableHandTracking())}
                  >
                    {handTrackingActive ? 'Stop Hand' : 'Start Hand'}
                  </button>
                  {isAndroidNative() && (
                    <button
                      type="button"
                      className="app-btn"
                      style={{ height: 22, fontSize: 9.5 }}
                      onClick={flipCamera}
                    >
                      Cam: {cameraFacing === 'back' ? 'Rear' : 'Front'}
                    </button>
                  )}
                </div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Pinch Gestures (Thumb + Index)</div>
                  <div className="setting-desc">Drag floating window titlebars, slide sliders, and scroll lists.</div>
                </div>
                <button
                  type="button"
                  className={`app-btn ${settings.interaction.pinchGesturesEnabled ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      interaction: { ...p.interaction, pinchGesturesEnabled: !p.interaction.pinchGesturesEnabled },
                    }))
                  }
                >
                  {settings.interaction.pinchGesturesEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Mirror Hand X Axis</div>
                  <div className="setting-desc">Toggle if front camera moves cursor opposite your hand.</div>
                </div>
                <button
                  type="button"
                  className={`app-btn ${settings.interaction.mirrorHandX ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      interaction: { ...p.interaction, mirrorHandX: !p.interaction.mirrorHandX },
                    }))
                  }
                >
                  {settings.interaction.mirrorHandX ? 'Mirrored' : 'Normal'}
                </button>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Hold Trigger Method</div>
                  <div className="setting-desc">Hover Dwell enables hands-free forefinger pointing.</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    className={`app-btn ${settings.interaction.triggerMode === 'press-hold' ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => updateSettings((p) => ({ ...p, interaction: { ...p.interaction, triggerMode: 'press-hold' } }))}
                  >
                    Press & Hold
                  </button>
                  <button
                    type="button"
                    className={`app-btn ${settings.interaction.triggerMode === 'hover-dwell' ? 'active' : ''}`}
                    style={{ height: 22, fontSize: 9.5 }}
                    onClick={() => updateSettings((p) => ({ ...p, interaction: { ...p.interaction, triggerMode: 'hover-dwell' } }))}
                  >
                    Hover Dwell
                  </button>
                </div>
              </div>
              <div className="setting-row">
                <div className="setting-title">Show Forefinger Coordinates</div>
                <button
                  type="button"
                  className={`app-btn ${settings.interaction.showCursorCoordinates ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      interaction: { ...p.interaction, showCursorCoordinates: !p.interaction.showCursorCoordinates },
                    }))
                  }
                >
                  {settings.interaction.showCursorCoordinates ? 'On' : 'Off'}
                </button>
              </div>
              <div className="setting-row">
                <div className="setting-title">Inline Countdown Readout</div>
                <button
                  type="button"
                  className={`app-btn ${settings.interaction.showHoldReadout ? 'active' : ''}`}
                  onClick={() =>
                    updateSettings((p) => ({
                      ...p,
                      interaction: { ...p.interaction, showHoldReadout: !p.interaction.showHoldReadout },
                    }))
                  }
                >
                  {settings.interaction.showHoldReadout ? 'On' : 'Off'}
                </button>
              </div>
            </div>
          )}

          {activeSettingsSection === 'system' && (
            <div>
              <div className="card-surface mono" style={{ fontSize: 10, lineHeight: 1.7, marginBottom: 10 }}>
                <div>OS: CURVEOS ({CURVEOS_CODENAME}) · v{CURVEOS_VERSION}</div>
                <div>
                  Runtime Type:{' '}
                  {nativeDevice
                    ? `Android Native APK (Camera2 + WebViewAssetLoader · App-level shell)`
                    : 'Interactive Web Spatial OS Prototype'}
                </div>
                <div>
                  Host Platform:{' '}
                  {nativeDevice
                    ? `${nativeDevice.manufacturer} ${nativeDevice.model} · Android ${nativeDevice.androidVersion} (API ${nativeDevice.sdkInt})`
                    : capabilities.platformLabel}
                </div>
                <div>Session Uptime: {kernelBus.getUptimeSeconds()} s</div>
                <div>
                  Camera:{' '}
                  {nativeDevice
                    ? `${nativeDevice.hasCameraHardware ? 'Hardware Present' : 'Absent'} (Perm: ${nativeDevice.cameraPermissionGranted ? 'Granted' : 'Not yet'})`
                    : capabilities.cameraApiAvailable
                      ? 'Web API Present'
                      : 'Absent'}
                </div>
                <div>Note: Standard Android APK cannot replace kernel, bootloader, or protected system launcher.</div>
              </div>
              <div className="setting-row">
                <div>
                  <div className="setting-title">Reset Prototype State</div>
                  <div className="setting-desc">Clears saved settings, VFS edits, and simulated Store installs.</div>
                </div>
                <HoldAction
                  label="Reset Prototype"
                  onActivate={resetPrototypeData}
                  showInlineBadge={false}
                  className="app-btn danger"
                >
                  Reset (5s)
                </HoldAction>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
