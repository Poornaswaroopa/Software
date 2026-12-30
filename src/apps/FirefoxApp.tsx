import React, { useState } from 'react';
import { SysIcon } from '../components/Icons';
import type { WindowInstance } from '../core/types';
import { isAndroidNative, launchAndroidApp } from '../hal/androidBridge';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

const BOOKMARKS = [
  { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Spatial_computing' },
  { label: 'MDN WebXR', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API' },
  { label: 'Mozilla Firefox', url: 'https://www.mozilla.org/firefox/' },
  { label: 'OpenXR Spec', url: 'https://www.khronos.org/openxr/' },
];

export const FirefoxApp: React.FC<{ win: WindowInstance }> = ({ win }) => {
  const { pushToast } = useOS();
  const [inputUrl, setInputUrl] = useState(win.payload?.url ?? 'https://en.wikipedia.org/wiki/Spatial_computing');
  const [activeUrl, setActiveUrl] = useState(win.payload?.url ?? 'https://en.wikipedia.org/wiki/Spatial_computing');
  const [previewEnabled, setPreviewEnabled] = useState(false);

  const normalizeUrl = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return activeUrl;
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const navigate = (raw: string) => {
    const next = normalizeUrl(raw);
    setInputUrl(next);
    setActiveUrl(next);
    setPreviewEnabled(true);
    pushToast('Navigation Ready', 'Web iframe preview attempted; external launch always works.', 'info');
  };

  const openNativeOrBrowser = () => {
    if (isAndroidNative()) {
      const res = launchAndroidApp('org.mozilla.firefox', activeUrl);
      if (res) {
        pushToast('Firefox Launch', res.message, res.status === 'launched-native' ? 'success' : 'info');
      }
      return;
    }
    window.open(activeUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="app-root">
      <div className="app-banner info">
        <span>
          {isAndroidNative()
            ? 'Android Native Bridge · Launches org.mozilla.firefox or default browser.'
            : 'Browser Entry Point · Native Firefox launch requires Android APK / OS bridge.'}
        </span>
        <button
          type="button"
          onClick={openNativeOrBrowser}
          className="app-btn primary"
          style={{ height: 22 }}
        >
          <SysIcon.ExternalLink size={11} />
          {isAndroidNative() ? 'Launch App' : 'Open Externally'}
        </button>
      </div>

      <div className="app-toolbar">
        <input
          id="firefox-url-input"
          type="url"
          value={inputUrl}
          onChange={(e) => setInputUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') navigate(inputUrl);
          }}
          className="app-input"
          style={{ flex: 1, minWidth: 140 }}
          placeholder="https://example.org"
          aria-label="Firefox address bar"
        />
        <HoldAction
          label="Load Preview"
          onActivate={() => navigate(inputUrl)}
          showInlineBadge={false}
          className="app-btn primary"
        >
          Go (5s)
        </HoldAction>
        <HoldAction
          label="Reset Home"
          onActivate={() => {
            setPreviewEnabled(false);
            setInputUrl('https://en.wikipedia.org/wiki/Spatial_computing');
          }}
          showInlineBadge={false}
          className="app-btn"
        >
          <SysIcon.Home size={11} />
        </HoldAction>
      </div>

      {previewEnabled ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <iframe
            title="Firefox Spatial Web Preview"
            src={activeUrl}
            sandbox="allow-scripts allow-same-origin allow-forms"
            style={{
              flex: 1,
              width: '100%',
              border: 0,
              background: '#fff',
            }}
          />
          <div
            className="mono"
            style={{
              fontSize: 9.5,
              padding: '4px 10px',
              background: 'rgba(6, 10, 16, 0.72)',
              color: 'var(--text-secondary)',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <span>If blank, site blocks iframe embedding via X-Frame-Options/CSP.</span>
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent-ice)' }}
            >
              Launch in browser →
            </a>
          </div>
        </div>
      ) : (
        <div className="app-body-scroll">
          <div className="card-surface" style={{ marginBottom: 10 }}>
            <div className="section-label">Firefox Spatial Integration</div>
            <p style={{ margin: '0 0 8px', fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              In a browser sandbox, CURVEOS cannot invoke the host OS Firefox executable directly. Use the
              external launch control for full Gecko browsing, or attempt an inline sandboxed web preview below.
            </p>
            <div className="mono" style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
              Native Intent Target: <code>curveos://launch?pkg=org.mozilla.firefox</code>
            </div>
          </div>

          <div className="section-label">Bookmarks</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 7 }}>
            {BOOKMARKS.map((bm) => (
              <div key={bm.url} className="card-surface" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 500, fontSize: 11.5 }}>{bm.label}</div>
                <div className="mono" style={{ fontSize: 9, color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                  {bm.url.replace('https://', '')}
                </div>
                <div style={{ display: 'flex', gap: 5, marginTop: 'auto' }}>
                  <HoldAction
                    label={`Preview ${bm.label}`}
                    onActivate={() => navigate(bm.url)}
                    showInlineBadge={false}
                    className="app-btn"
                    style={{ flex: 1, height: 22, fontSize: 9.5 }}
                  >
                    Preview
                  </HoldAction>
                  <a
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="app-btn primary"
                    style={{ height: 22, fontSize: 9.5, textDecoration: 'none' }}
                  >
                    Open
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
