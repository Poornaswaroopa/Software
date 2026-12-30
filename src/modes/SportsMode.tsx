import React, { useEffect, useState } from 'react';
import { SysIcon } from '../components/Icons';
import { soundEngine } from '../core/audio';
import type { SportsSessionState } from '../core/types';
import { HoldAction } from '../interaction/HoldAction';
import { useOS } from '../state/OSContext';

const INITIAL_MARKERS: SportsSessionState['tacticMarkers'] = [
  { id: 'h1', team: 'home', x: 22, y: 50 },
  { id: 'h2', team: 'home', x: 38, y: 30 },
  { id: 'h3', team: 'home', x: 38, y: 70 },
  { id: 'a1', team: 'away', x: 78, y: 50 },
  { id: 'a2', team: 'away', x: 62, y: 32 },
  { id: 'a3', team: 'away', x: 62, y: 68 },
  { id: 'ball', team: 'ball', x: 50, y: 50 },
];

const FIXTURES = [
  { league: 'Premier League', match: 'Matchday Live Feed', link: 'https://www.jiohotstar.com/in/sports' },
  { league: 'International Cricket', match: 'Live Scorecard & Stream', link: 'https://www.jiohotstar.com/in/sports' },
  { league: 'Court & Arena Highlights', match: 'YouTube Sports Hub', link: 'https://www.youtube.com/sports' },
];

function formatStopwatch(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const tenths = Math.floor((ms % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * Dedicated CURVEOS Sports Mode.
 * STRICT REQUIREMENT: NO health checks, NO medical measurements, NO heart-rate or biometric tracking.
 * Focuses exclusively on sports experience: scoreboard, match stopwatch, tactical board, and streams.
 */
export const SportsWorkspace: React.FC = () => {
  const { setMode } = useOS();
  const [sport, setSport] = useState<SportsSessionState['sport']>('Football');
  const [homeScore, setHomeScore] = useState(2);
  const [awayScore, setAwayScore] = useState(1);
  const [period, setPeriod] = useState('2nd Half');
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const [markers, setMarkers] = useState(INITIAL_MARKERS);
  const [activeTeamBrush, setActiveTeamBrush] = useState<'home' | 'away' | 'ball'>('home');

  useEffect(() => {
    if (!running) return;
    const start = Date.now() - elapsedMs;
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const handlePitchClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(8, Math.min(92, ((e.clientY - rect.top) / rect.height) * 100));
    if (activeTeamBrush === 'ball') {
      setMarkers((prev) => prev.map((m) => (m.id === 'ball' ? { ...m, x, y } : m)));
      return;
    }
    setMarkers((prev) => [
      ...prev.filter((m) => m.id !== `${activeTeamBrush}-custom`),
      { id: `${activeTeamBrush}-custom`, team: activeTeamBrush, x, y },
    ]);
  };

  return (
    <div className="home-workspace" style={{ gap: 10 }}>
      <div className="home-identity-bar">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SysIcon.Sports size={18} />
            <h1 style={{ fontSize: 19, letterSpacing: '0.12em' }}>SPORTS MODE</h1>
          </div>
          <p className="home-tagline">Match scoreboard, tactical field board &amp; session clock · Zero health tracking</p>
        </div>

        <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
          {(['Football', 'Cricket', 'Basketball', 'Tennis'] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={`app-btn ${sport === s ? 'active' : ''}`}
              style={{ height: 22, fontSize: 9.5, padding: '0 7px' }}
              onClick={() => setSport(s)}
            >
              {s}
            </button>
          ))}
          <HoldAction
            label="Exit Sports Mode"
            onActivate={() => setMode('ar')}
            showInlineBadge={false}
            className="app-btn"
            style={{ height: 22, fontSize: 9.5 }}
          >
            Exit (5s)
          </HoldAction>
        </div>
      </div>

      <div className="sports-grid" style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {/* Left column: Scoreboard + Match Clock */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="sports-scoreboard">
            <div style={{ textAlign: 'center' }}>
              <div className="mono" style={{ fontSize: 9.5, color: 'var(--accent-ice)' }}>HOME</div>
              <div className="sports-score-num">{homeScore}</div>
              <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                <button type="button" className="app-btn" style={{ height: 20, padding: '0 7px' }} onClick={() => setHomeScore((v) => Math.max(0, v - 1))}>−</button>
                <button type="button" className="app-btn primary" style={{ height: 20, padding: '0 7px' }} onClick={() => setHomeScore((v) => v + 1)}>+</button>
              </div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div className="mono" style={{ fontSize: 9, color: 'var(--text-muted)' }}>{sport.toUpperCase()}</div>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="app-input mono"
                style={{ height: 22, fontSize: 9.5, marginTop: 4 }}
                aria-label="Match period"
              >
                <option>1st Half</option>
                <option>Halftime</option>
                <option>2nd Half</option>
                <option>Innings 1</option>
                <option>Innings 2</option>
                <option>Q4 / Final</option>
              </select>
              <button
                type="button"
                className="mono"
                style={{ display: 'block', margin: '4px auto 0', fontSize: 9, color: 'var(--text-muted)' }}
                onClick={() => {
                  setHomeScore(0);
                  setAwayScore(0);
                }}
              >
                Reset Score
              </button>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div className="mono" style={{ fontSize: 9.5, color: 'var(--accent-amber)' }}>AWAY</div>
              <div className="sports-score-num">{awayScore}</div>
              <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                <button type="button" className="app-btn" style={{ height: 20, padding: '0 7px' }} onClick={() => setAwayScore((v) => Math.max(0, v - 1))}>−</button>
                <button type="button" className="app-btn primary" style={{ height: 20, padding: '0 7px' }} onClick={() => setAwayScore((v) => v + 1)}>+</button>
              </div>
            </div>
          </div>

          <div className="card-surface" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="section-label" style={{ margin: 0 }}>Match Stopwatch</span>
              <span className="mono" style={{ fontSize: 18, fontWeight: 600, color: 'var(--accent-ice)' }}>
                {formatStopwatch(elapsedMs)}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`app-btn ${running ? 'danger' : 'primary'}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setRunning((r) => !r);
                  soundEngine.stopwatchTick();
                }}
              >
                {running ? 'Pause' : 'Start Clock'}
              </button>
              <button
                type="button"
                className="app-btn"
                onClick={() => setLaps((prev) => [elapsedMs, ...prev].slice(0, 4))}
                disabled={elapsedMs === 0}
              >
                Lap
              </button>
              <button
                type="button"
                className="app-btn"
                onClick={() => {
                  setRunning(false);
                  setElapsedMs(0);
                  setLaps([]);
                }}
              >
                Reset
              </button>
            </div>
            {laps.length > 0 && (
              <div className="mono" style={{ display: 'flex', gap: 8, fontSize: 9.5, color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
                {laps.map((l, idx) => (
                  <span key={`${l}-${idx}`}>L{laps.length - idx}: {formatStopwatch(l)}</span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Tactical Board + Live Stream Entry */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card-surface" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="section-label" style={{ margin: 0 }}>Tactical Field Board</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['home', 'away', 'ball'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`app-btn ${activeTeamBrush === t ? 'active' : ''}`}
                    style={{ height: 19, padding: '0 6px', fontSize: 8.5, textTransform: 'capitalize' }}
                    onClick={() => setActiveTeamBrush(t)}
                  >
                    {t}
                  </button>
                ))}
                <button
                  type="button"
                  className="app-btn"
                  style={{ height: 19, padding: '0 6px', fontSize: 8.5 }}
                  onClick={() => setMarkers(INITIAL_MARKERS)}
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="tactics-pitch" onClick={handlePitchClick} role="application" aria-label="Interactive tactical field board">
              {/* Field markings */}
              <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.42)' }} />
              <div style={{ position: 'absolute', left: '50%', top: '50%', width: 42, height: 42, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.42)', transform: 'translate(-50%, -50%)' }} />
              {markers.map((m) => (
                <div
                  key={m.id}
                  className="tactics-marker"
                  style={{
                    left: `${m.x}%`,
                    top: `${m.y}%`,
                    width: m.team === 'ball' ? 11 : 15,
                    height: m.team === 'ball' ? 11 : 15,
                    background:
                      m.team === 'home'
                        ? '#5bc8f5'
                        : m.team === 'away'
                          ? '#f0b868'
                          : '#ffffff',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="card-surface" style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="section-label" style={{ margin: 0 }}>Broadcast Shortcuts</div>
            {FIXTURES.map((f) => (
              <a
                key={f.league}
                href={f.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  textDecoration: 'none',
                  color: 'var(--text-primary)',
                  fontSize: 10,
                  padding: '3px 0',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <span>{f.league} — <span style={{ color: 'var(--text-muted)' }}>{f.match}</span></span>
                <SysIcon.ExternalLink size={10} />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="mono" style={{ fontSize: 9, color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
        <span>Click pitch to place {activeTeamBrush} tactical marker.</span>
        <span>Sports interface only — no biometric or health features.</span>
      </div>
    </div>
  );
};
