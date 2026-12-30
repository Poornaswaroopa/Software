import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../core/audio';
import { triggerAndroidHaptic } from '../hal/androidBridge';
import { useOS } from '../state/OSContext';

interface HoldSession {
  id: string;
  label: string;
  progress: number;
  elapsedMs: number;
  durationMs: number;
  status: 'idle' | 'holding' | 'cancelled' | 'completed';
}

interface HoldEngineContextValue {
  beginHold: (id: string, label: string, onActivate: () => void) => void;
  cancelHold: (id: string, reason?: 'left' | 'released') => void;
  activeHold: HoldSession | null;
}

const HoldEngineContext = createContext<HoldEngineContextValue | null>(null);

const RING_RADIUS = 23;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const HoldEngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useOS();
  const durationMs = settings.interaction.holdDurationMs; // Strictly 5000 ms

  const cursorRef = useRef<HTMLDivElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const lastMilestoneRef = useRef<number>(0);

  const sessionRef = useRef<{
    id: string;
    label: string;
    startedAt: number;
    onActivate: () => void;
  } | null>(null);

  const [activeHold, setActiveHold] = useState<HoldSession | null>(null);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearStatusSoon = useCallback((ms = 750) => {
    if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => {
      setActiveHold(null);
    }, ms);
  }, []);

  const cancelHold = useCallback(
    (id: string, _reason?: 'left' | 'released') => {
      if (!sessionRef.current || sessionRef.current.id !== id) return;
      stopRaf();
      const elapsed = performance.now() - sessionRef.current.startedAt;
      const label = sessionRef.current.label;
      sessionRef.current = null;
      lastMilestoneRef.current = 0;

      if (elapsed > 140) {
        soundEngine.holdCancel();
        triggerAndroidHaptic('cancel');
        setActiveHold({
          id,
          label,
          progress: Math.min(1, elapsed / durationMs),
          elapsedMs: elapsed,
          durationMs,
          status: 'cancelled',
        });
        clearStatusSoon(820);
      } else {
        setActiveHold(null);
      }
    },
    [durationMs, stopRaf, clearStatusSoon],
  );

  const beginHold = useCallback(
    (id: string, label: string, onActivate: () => void) => {
      stopRaf();
      if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
      const startedAt = performance.now();
      sessionRef.current = { id, label, startedAt, onActivate };
      lastMilestoneRef.current = 0;
      soundEngine.holdStart();
      triggerAndroidHaptic('tick');

      setActiveHold({
        id,
        label,
        progress: 0,
        elapsedMs: 0,
        durationMs,
        status: 'holding',
      });

      const tick = (now: number) => {
        const cur = sessionRef.current;
        if (!cur || cur.id !== id) return;
        const elapsedMs = now - cur.startedAt;
        const progress = Math.min(1, elapsedMs / durationMs);

        // Acoustic & haptic feedback milestone each full second (1..4)
        const sec = Math.floor(elapsedMs / 1000);
        if (sec > lastMilestoneRef.current && sec < 5) {
          lastMilestoneRef.current = sec;
          soundEngine.holdMilestone(sec);
          triggerAndroidHaptic('tick');
        }

        if (elapsedMs >= durationMs) {
          stopRaf();
          const fn = cur.onActivate;
          sessionRef.current = null;
          lastMilestoneRef.current = 0;
          soundEngine.holdActivate();
          triggerAndroidHaptic('activate');
          setActiveHold({
            id,
            label: cur.label,
            progress: 1,
            elapsedMs: durationMs,
            durationMs,
            status: 'completed',
          });
          fn();
          clearStatusSoon(600);
          return;
        }

        setActiveHold({
          id,
          label: cur.label,
          progress,
          elapsedMs,
          durationMs,
          status: 'holding',
        });
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    },
    [durationMs, stopRaf, clearStatusSoon],
  );

  // Track pointer position directly on DOM ref for silky 60fps zero-rerender forefinger reticle
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = cursorRef.current;
      if (!el) return;
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (coordRef.current) {
        coordRef.current.textContent = `${Math.round(e.clientX)},${Math.round(e.clientY)}`;
      }
      const target = document.elementFromPoint(e.clientX, e.clientY);
      const interactive = Boolean(target?.closest('button, a, [data-hold-target], input[type="range"]'));
      el.classList.toggle('over-target', interactive);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      stopRaf();
    };
  }, [stopRaf]);

  // Cancel active hold if window loses focus
  useEffect(() => {
    const onBlur = () => {
      if (sessionRef.current) cancelHold(sessionRef.current.id, 'released');
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, [cancelHold]);

  const progress = activeHold?.progress ?? 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const remainingSec = activeHold
    ? Math.max(0, (activeHold.durationMs - activeHold.elapsedMs) / 1000).toFixed(1)
    : '5.0';

  const statusClass =
    activeHold?.status === 'cancelled'
      ? 'cancelled'
      : activeHold?.status === 'completed'
        ? 'completed'
        : '';

  return (
    <HoldEngineContext.Provider value={{ beginHold, cancelHold, activeHold }}>
      {children}

      {/* Global Forefinger Reticle (Mouse Simulation Mode) */}
      <div
        ref={cursorRef}
        className={`forefinger-cursor ${activeHold?.status === 'holding' ? 'holding' : ''}`}
        aria-hidden="true"
      >
        <div className="forefinger-reticle">
          <svg className="forefinger-ring-svg" viewBox="0 0 54 54">
            <circle className="forefinger-ring-track" cx="27" cy="27" r={RING_RADIUS} />
            {activeHold && (
              <circle
                className={`forefinger-ring-progress ${statusClass}`}
                cx="27"
                cy="27"
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
              />
            )}
          </svg>
          <div className="forefinger-dot" />
          <div className="forefinger-stem" />

          {(activeHold || settings.interaction.showCursorCoordinates) && (
            <div
              className={`forefinger-hud ${
                activeHold?.status === 'holding'
                  ? 'active'
                  : activeHold?.status === 'cancelled'
                    ? 'cancelled'
                    : ''
              }`}
            >
              {activeHold?.status === 'holding' && (
                <span>
                  {activeHold.label} · {remainingSec}s
                </span>
              )}
              {activeHold?.status === 'cancelled' && <span>Released early · hold 5s</span>}
              {activeHold?.status === 'completed' && <span>Activated</span>}
              {settings.interaction.showCursorCoordinates && !activeHold && (
                <span ref={coordRef}>0,0</span>
              )}
            </div>
          )}
        </div>
      </div>
    </HoldEngineContext.Provider>
  );
};

export function useHoldEngine(): HoldEngineContextValue {
  const ctx = useContext(HoldEngineContext);
  if (!ctx) throw new Error('useHoldEngine must be used inside HoldEngineProvider');
  return ctx;
}
