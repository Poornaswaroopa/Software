import React, { useEffect, useState } from 'react';
import { CurveOSLogo } from '../components/Icons';
import { CURVEOS_CODENAME, CURVEOS_VERSION } from '../core/kernel';

export const BootSplash: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [pct, setPct] = useState(12);
  const [status, setStatus] = useState('Initializing spatial layout engine…');
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      setPct(48);
      setStatus('Probing camera, WebXR, and input HAL…');
    }, 240);
    const t2 = window.setTimeout(() => {
      setPct(84);
      setStatus('Calibrating WindAR 45×30 / 30×10 optics…');
    }, 560);
    const t3 = window.setTimeout(() => {
      setPct(100);
      setStatus('Ready — hold any control 5.0s to activate');
      setFade(true);
    }, 880);
    const t4 = window.setTimeout(onDone, 1220);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onDone]);

  return (
    <div className={`boot-splash ${fade ? 'fade-out' : ''}`} role="status" aria-live="polite">
      <CurveOSLogo size={42} />
      <div className="display-font" style={{ fontSize: 22, letterSpacing: '0.26em', fontWeight: 600 }}>
        CURVEOS
      </div>
      <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-secondary)', letterSpacing: '0.08em' }}>
        {CURVEOS_CODENAME} Spatial OS · v{CURVEOS_VERSION}
      </div>
      <div className="boot-progress-track">
        <div className="boot-progress-bar" style={{ width: `${pct}%` }} />
      </div>
      <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
        {status}
      </div>
    </div>
  );
};
