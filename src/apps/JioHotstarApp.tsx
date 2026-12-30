import React from 'react';
import { SysIcon } from '../components/Icons';
import { isAndroidNative, launchAndroidApp } from '../hal/androidBridge';
import { useOS } from '../state/OSContext';

const SECTIONS = [
  { label: 'JioHotstar Home', note: 'Official streaming portal', url: 'https://www.jiohotstar.com/' },
  { label: 'Live Sports', note: 'Cricket, football & tournament streams', url: 'https://www.jiohotstar.com/in/sports' },
  { label: 'Movies & Originals', note: 'Full catalog in external browser', url: 'https://www.jiohotstar.com/in/movies' },
];

export const JioHotstarApp: React.FC = () => {
  const { pushToast } = useOS();

  const openHotstar = () => {
    if (isAndroidNative()) {
      const res = launchAndroidApp('in.startv.hotstar', 'https://www.jiohotstar.com/');
      if (res) pushToast('JioHotstar Launch', res.message, res.status === 'launched-native' ? 'success' : 'info');
      return;
    }
    window.open('https://www.jiohotstar.com/', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="app-root">
      <div className="app-banner info">
        <span>
          {isAndroidNative()
            ? 'Android Bridge · Launches in.startv.hotstar or official web app.'
            : 'Web Entry Point · DRM & frame headers require launching JioHotstar externally.'}
        </span>
        <button
          type="button"
          onClick={openHotstar}
          className="app-btn primary"
          style={{ height: 22 }}
        >
          <SysIcon.ExternalLink size={11} />
          Launch Site
        </button>
      </div>

      <div className="app-body-scroll">
        <div className="card-surface" style={{ marginBottom: 10 }}>
          <div className="display-font" style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>
            JioHotstar Spatial Portal
          </div>
          <p style={{ margin: 0, fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            Protected streaming services enforce Widevine/DRM and <code>X-Frame-Options</code> policies that
            prevent iframe embedding inside spatial web prototypes. CURVEOS launches the official JioHotstar
            web experience cleanly without fabricating simulated playback.
          </p>
        </div>

        <div className="section-label">Supported Channels</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 7, marginBottom: 10 }}>
          {SECTIONS.map((s) => (
            <a
              key={s.url}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface"
              style={{ textDecoration: 'none', color: 'var(--text-primary)' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600, fontSize: 11.5 }}>{s.label}</span>
                <SysIcon.ExternalLink size={11} />
              </div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 4 }}>{s.note}</div>
            </a>
          ))}
        </div>

        <div className="card-surface mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
          Native Android XR / CURVEOS Package Binding: <code>in.startv.hotstar</code>
        </div>
      </div>
    </div>
  );
};
