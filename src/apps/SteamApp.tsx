import React, { useState } from 'react';
import { SysIcon } from '../components/Icons';
import { isAndroidNative, launchAndroidApp } from '../hal/androidBridge';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

const STEAM_LINKS = [
  { title: 'Steam Store', note: 'Browse PC & VR titles externally', url: 'https://store.steampowered.com/' },
  { title: 'SteamVR Hub', note: 'OpenXR / VR catalog page', url: 'https://store.steampowered.com/vr/' },
  { title: 'Steam Community', note: 'Friends, workshops, discussions', url: 'https://steamcommunity.com/' },
];

export const SteamApp: React.FC = () => {
  const { pushToast } = useOS();
  const [launchAttempted, setLaunchAttempted] = useState(false);

  const triggerProtocol = () => {
    setLaunchAttempted(true);
    if (isAndroidNative()) {
      const res = launchAndroidApp('com.valvesoftware.android.steam.community', 'https://store.steampowered.com/');
      if (res) {
        pushToast('Steam Launch', res.message, res.status === 'launched-native' ? 'success' : 'info');
      }
      return;
    }
    pushToast(
      'Protocol URI Dispatched',
      'Browser handed off steam://open/main. Native client detection requires CURVEOS host bridge.',
      'warning',
    );
    window.location.href = 'steam://open/main';
  };

  return (
    <div className="app-root">
      <div className="app-banner">
        <span>Protocol Bridge · Cannot verify native Steam installation inside web sandbox.</span>
        <a
          href="https://store.steampowered.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="app-btn primary"
          style={{ height: 22, textDecoration: 'none' }}
        >
          <SysIcon.ExternalLink size={11} />
          Steam Web
        </a>
      </div>

      <div className="app-body-scroll">
        <div className="card-surface" style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div className="display-font" style={{ fontSize: 15, fontWeight: 600 }}>Steam Spatial Entry</div>
              <div className="mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                Protocol: steam://open/main · Target Native Runtime: Linux x86_64 / Proton / SteamVR
              </div>
            </div>
            <HoldAction
              label="Launch Steam Protocol"
              onActivate={triggerProtocol}
              showInlineBadge={false}
              className="app-btn primary"
            >
              Launch Client (5s)
            </HoldAction>
          </div>
          {launchAttempted && (
            <p className="mono" style={{ margin: '8px 0 0', fontSize: 9.5, color: 'var(--accent-amber)' }}>
              Handoff dispatched to OS handler. If nothing opened, Steam desktop client is not installed or blocked by browser policy.
            </p>
          )}
        </div>

        <div className="section-label">Supported Web Destinations</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 7, marginBottom: 10 }}>
          {STEAM_LINKS.map((item) => (
            <a
              key={item.url}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface"
              style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: 11.5 }}>{item.title}</span>
                <SysIcon.ExternalLink size={11} />
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 4 }}>{item.note}</div>
            </a>
          ))}
        </div>

        <div className="card-surface">
          <div className="section-label">Hardware Integration Path</div>
          <p style={{ margin: 0, fontSize: 10.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            On native CURVEOS Linux builds with OpenXR, Steam connects via Monado/OpenXR or SteamVR compositor
            passthrough, rendering games into the 45 × 30 cm curved spatial theatre. Browser prototypes cannot
            read local Steam library manifests (<code>libraryfolders.vdf</code>).
          </p>
        </div>
      </div>
    </div>
  );
};
