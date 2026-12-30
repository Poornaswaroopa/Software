import React, { useState } from 'react';
import { SysIcon } from '../components/Icons';
import { isAndroidNative, launchAndroidApp } from '../hal/androidBridge';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) return u.pathname.replace('/', '') || null;
    const v = u.searchParams.get('v');
    if (v) return v;
    const embed = u.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embed) return embed[1];
  } catch {
    return null;
  }
  return null;
}

const CHANNELS = [
  { label: 'YouTube Home', url: 'https://www.youtube.com/' },
  { label: 'Live Sports', url: 'https://www.youtube.com/sports' },
  { label: 'Technology', url: 'https://www.youtube.com/results?search_query=spatial+computing+AR+VR' },
  { label: 'Ambient Audio', url: 'https://www.youtube.com/results?search_query=calm+ambient+focus' },
];

export const YouTubeApp: React.FC = () => {
  const { pushToast } = useOS();
  const [urlInput, setUrlInput] = useState('');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadVideo = () => {
    const parsed = extractYouTubeId(urlInput);
    if (!parsed) {
      setError('Enter a valid YouTube URL or 11-character video ID.');
      return;
    }
    setError(null);
    setVideoId(parsed);
  };

  const openNativeYouTube = () => {
    if (isAndroidNative()) {
      const res = launchAndroidApp('com.google.android.youtube', 'https://www.youtube.com/');
      if (res) pushToast('YouTube Launch', res.message, res.status === 'launched-native' ? 'success' : 'info');
      return;
    }
    window.open('https://www.youtube.com/', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="app-root">
      <div className="app-banner info">
        <span>
          {isAndroidNative()
            ? 'Android Bridge · Launches YouTube app (or web fallback) + inline embed.'
            : 'YouTube Web Integration · Uses privacy-enhanced embed player when online.'}
        </span>
        <button
          type="button"
          onClick={openNativeYouTube}
          className="app-btn primary"
          style={{ height: 22 }}
        >
          <SysIcon.ExternalLink size={11} />
          Open YouTube
        </button>
      </div>

      <div className="app-toolbar">
        <input
          id="youtube-id-input"
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') loadVideo();
          }}
          className="app-input"
          style={{ flex: 1 }}
          placeholder="Paste YouTube video URL or 11-char ID…"
          aria-label="YouTube video URL or ID"
        />
        <HoldAction label="Load Video" onActivate={loadVideo} showInlineBadge={false} className="app-btn primary">
          Embed (5s)
        </HoldAction>
        {videoId && (
          <HoldAction
            label="Clear Player"
            onActivate={() => setVideoId(null)}
            showInlineBadge={false}
            className="app-btn"
          >
            Clear
          </HoldAction>
        )}
      </div>

      {error && (
        <div className="app-banner">
          <span>{error}</span>
        </div>
      )}

      {videoId ? (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', background: '#05080d' }}>
          <iframe
            title="YouTube Embed Player"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            style={{ width: '100%', flex: 1, border: 0 }}
          />
          <div className="mono" style={{ fontSize: 9.5, padding: '4px 10px', color: 'var(--text-muted)' }}>
            Playback requires active internet and video owner allowing embedding.
          </div>
        </div>
      ) : (
        <div className="app-body-scroll">
          <div className="card-surface" style={{ marginBottom: 10 }}>
            <div className="section-label">Supported Playback</div>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Paste any YouTube watch URL or video ID to open it inside this floating WindAR window using
              the official <code>youtube-nocookie.com</code> embed endpoint. CURVEOS never fakes offline playback.
            </p>
          </div>
          <div className="section-label">Quick Entry Points</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 7 }}>
            {CHANNELS.map((ch) => (
              <a
                key={ch.url}
                href={ch.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card-surface"
                style={{
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontWeight: 500, fontSize: 11 }}>{ch.label}</span>
                <SysIcon.ExternalLink size={11} />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
