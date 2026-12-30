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

interface RegisteredTarget {
  label: string;
  onActivate: () => void;
  disabled: boolean;
}

interface HoldEngineContextValue {
  beginHold: (id: string, label: string, onActivate: () => void) => void;
  cancelHold: (id: string, reason?: 'left' | 'released') => void;
  registerTarget: (id: string, label: string, onActivate: () => void, disabled: boolean) => () => void;
  activeHold: HoldSession | null;
}

const HoldEngineContext = createContext<HoldEngineContextValue | null>(null);

const RING_RADIUS = 23;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TREMOR_GRACE_MS = 320; // Natural hand tremor grace so 5s dwell doesn't reset accidentally

export const HoldEngineProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, setHandDetected } = useOS();
  const durationMs = settings.interaction.holdDurationMs; // Strictly 5000 ms
  const mirrorHandX = settings.interaction.mirrorHandX;
  const pinchEnabled = settings.interaction.pinchGesturesEnabled;

  const cursorRef = useRef<HTMLDivElement | null>(null);
  const coordRef = useRef<HTMLSpanElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const graceTimerRef = useRef<number | null>(null);
  const lastMilestoneRef = useRef<number>(0);

  const registryRef = useRef(new Map<string, RegisteredTarget>());
  const lastHandTargetIdRef = useRef<string | null>(null);
  const lastHandDetectedRef = useRef(false);
  const handPosRef = useRef({ x: -100, y: -100 });
  const pinchStateRef = useRef<{
    pinching: boolean;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    slider: HTMLInputElement | null;
    scroller: HTMLElement | null;
    titlebar: HTMLElement | null;
    pointerId: number;
  }>({
    pinching: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    slider: null,
    scroller: null,
    titlebar: null,
    pointerId: 91,
  });

  const sessionRef = useRef<{
    id: string;
    label: string;
    startedAt: number;
    onActivate: () => void;
  } | null>(null);

  const [activeHold, setActiveHold] = useState<HoldSession | null>(null);
  const [isPinchingUi, setIsPinchingUi] = useState(false);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearGrace = useCallback(() => {
    if (graceTimerRef.current !== null) {
      window.clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
    }
  }, []);

  const clearStatusSoon = useCallback((ms = 750) => {
    if (clearTimerRef.current !== null) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => {
      setActiveHold(null);
    }, ms);
  }, []);

  const registerTarget = useCallback(
    (id: string, label: string, onActivate: () => void, disabled: boolean) => {
      registryRef.current.set(id, { label, onActivate, disabled });
      return () => {
        registryRef.current.delete(id);
      };
    },
    [],
  );

  const cancelHold = useCallback(
    (id: string, _reason?: 'left' | 'released') => {
      clearGrace();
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
    [durationMs, stopRaf, clearStatusSoon, clearGrace],
  );

  const beginHold = useCallback(
    (id: string, label: string, onActivate: () => void) => {
      clearGrace();
      if (sessionRef.current?.id === id) return; // Already holding this exact target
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
          lastHandTargetIdRef.current = null;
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
          clearStatusSoon(650);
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
    [durationMs, stopRaf, clearStatusSoon, clearGrace],
  );

  // Track pointer position directly on DOM ref (60 fps zero-rerender reticle)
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
      clearGrace();
    };
  }, [stopRaf, clearGrace]);

  // Live on-device MediaPipe Hand Tracking stream -> full hands-free control of EVERY app & button
  useEffect(() => {
    window.__onCurveOSHandFrame = (detected, xNorm, yNorm, pinching, _confidence, _thumbX, _thumbY) => {
      const cursor = cursorRef.current;
      if (detected !== lastHandDetectedRef.current) {
        lastHandDetectedRef.current = detected;
        setHandDetected(detected);
      }

      if (!detected) {
        if (pinchStateRef.current.pinching) {
          pinchStateRef.current.pinching = false;
          pinchStateRef.current.slider = null;
          pinchStateRef.current.scroller = null;
          if (pinchStateRef.current.titlebar) {
            pinchStateRef.current.titlebar.dispatchEvent(
              new PointerEvent('pointerup', { bubbles: true, clientX: handPosRef.current.x, clientY: handPosRef.current.y }),
            );
            pinchStateRef.current.titlebar = null;
          }
          setIsPinchingUi(false);
        }
        if (lastHandTargetIdRef.current && graceTimerRef.current === null) {
          const prevId = lastHandTargetIdRef.current;
          graceTimerRef.current = window.setTimeout(() => {
            lastHandTargetIdRef.current = null;
            cancelHold(prevId, 'left');
          }, TREMOR_GRACE_MS);
        }
        return;
      }

      const normX = mirrorHandX ? 1 - xNorm : xNorm;
      const vx = Math.max(2, Math.min(window.innerWidth - 2, normX * window.innerWidth));
      const vy = Math.max(2, Math.min(window.innerHeight - 2, yNorm * window.innerHeight));
      const dx = vx - handPosRef.current.x;
      const dy = vy - handPosRef.current.y;
      handPosRef.current = { x: vx, y: vy };

      if (cursor) {
        cursor.style.transform = `translate3d(${vx}px, ${vy}px, 0)`;
      }
      if (coordRef.current) {
        coordRef.current.textContent = `H ${Math.round(vx)},${Math.round(vy)}`;
      }

      const hit = document.elementFromPoint(vx, vy) as HTMLElement | null;

      // PINCH gestures: drag window titlebars, slide range inputs, or scroll inside app panels
      if (pinchEnabled) {
        const ps = pinchStateRef.current;
        if (pinching && !ps.pinching) {
          ps.pinching = true;
          ps.startX = vx;
          ps.startY = vy;
          ps.lastX = vx;
          ps.lastY = vy;
          ps.slider = hit?.closest('input[type="range"]') as HTMLInputElement | null;
          ps.titlebar = hit?.closest('.window-titlebar') as HTMLElement | null;
          ps.scroller = hit?.closest('.app-body-scroll, .fm-sidebar, .settings-nav') as HTMLElement | null;
          if (ps.titlebar && !hit?.closest('button')) {
            ps.titlebar.dispatchEvent(
              new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: ps.pointerId, clientX: vx, clientY: vy }),
            );
          }
          triggerAndroidHaptic('tick');
          setIsPinchingUi(true);
        } else if (pinching && ps.pinching) {
          if (ps.slider) {
            const rect = ps.slider.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (vx - rect.left) / Math.max(1, rect.width)));
            const min = Number(ps.slider.min || 0);
            const max = Number(ps.slider.max || 100);
            const nextVal = String(Math.round(min + ratio * (max - min)));
            if (ps.slider.value !== nextVal) {
              const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
              setter?.call(ps.slider, nextVal);
              ps.slider.dispatchEvent(new Event('input', { bubbles: true }));
              ps.slider.dispatchEvent(new Event('change', { bubbles: true }));
            }
          } else if (ps.titlebar) {
            ps.titlebar.dispatchEvent(
              new PointerEvent('pointermove', { bubbles: true, pointerId: ps.pointerId, clientX: vx, clientY: vy }),
            );
          } else if (ps.scroller && Math.abs(dy) > 1.5) {
            ps.scroller.scrollTop -= dy * 1.45;
          }
          ps.lastX = vx;
          ps.lastY = vy;
          return;
        } else if (!pinching && ps.pinching) {
          if (ps.titlebar) {
            ps.titlebar.dispatchEvent(
              new PointerEvent('pointerup', { bubbles: true, pointerId: ps.pointerId, clientX: vx, clientY: vy }),
            );
          }
          ps.pinching = false;
          ps.slider = null;
          ps.titlebar = null;
          ps.scroller = null;
          setIsPinchingUi(false);
        }
      }

      // Hit-test ANY interactive element: HoldAction (registered) OR standard button/link/card inside apps
      const holdEl = hit?.closest('[data-hold-id]') as HTMLElement | null;
      const genericEl = !holdEl
        ? (hit?.closest('button:not(:disabled), a[href], .fm-item-card, .fm-table tbody tr') as HTMLElement | null)
        : null;

      cursor?.classList.toggle('over-target', Boolean(holdEl || genericEl));

      if (holdEl) {
        const holdId = holdEl.getAttribute('data-hold-id') || '';
        const target = registryRef.current.get(holdId);
        if (target && !target.disabled) {
          clearGrace();
          if (lastHandTargetIdRef.current !== holdId) {
            if (lastHandTargetIdRef.current) cancelHold(lastHandTargetIdRef.current, 'left');
            lastHandTargetIdRef.current = holdId;
            beginHold(holdId, target.label, target.onActivate);
          }
          return;
        }
      }

      if (genericEl) {
        const genId = `gen-${genericEl.id || genericEl.textContent?.trim().slice(0, 18) || 'ctrl'}-${Math.round(genericEl.getBoundingClientRect().left)}`;
        const label =
          genericEl.getAttribute('aria-label') ||
          genericEl.textContent?.trim().slice(0, 22) ||
          'Control';
        clearGrace();
        if (lastHandTargetIdRef.current !== genId) {
          if (lastHandTargetIdRef.current) cancelHold(lastHandTargetIdRef.current, 'left');
          lastHandTargetIdRef.current = genId;
          beginHold(genId, label, () => {
            genericEl.click();
          });
        }
        return;
      }

      // Hand left all buttons -> apply tremor grace before cancelling hold
      if (lastHandTargetIdRef.current && graceTimerRef.current === null && Math.hypot(dx, dy) >= 0) {
        const prevId = lastHandTargetIdRef.current;
        graceTimerRef.current = window.setTimeout(() => {
          lastHandTargetIdRef.current = null;
          cancelHold(prevId, 'left');
        }, TREMOR_GRACE_MS);
      }
    };

    return () => {
      delete window.__onCurveOSHandFrame;
    };
  }, [beginHold, cancelHold, clearGrace, mirrorHandX, pinchEnabled, setHandDetected]);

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
    <HoldEngineContext.Provider value={{ beginHold, cancelHold, registerTarget, activeHold }}>
      {children}

      {/* Global Forefinger Reticle (Mouse Sim OR Live MediaPipe Hand Tracking) */}
      <div
        ref={cursorRef}
        className={`forefinger-cursor ${activeHold?.status === 'holding' ? 'holding' : ''} ${isPinchingUi ? 'pinching' : ''}`}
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
          {isPinchingUi && <div className="forefinger-pinch-ring" />}
          <div className="forefinger-stem" />

          {(activeHold || isPinchingUi || settings.interaction.showCursorCoordinates) && (
            <div
              className={`forefinger-hud ${
                activeHold?.status === 'holding'
                  ? 'active'
                  : activeHold?.status === 'cancelled'
                    ? 'cancelled'
                    : isPinchingUi
                      ? 'active'
                      : ''
              }`}
            >
              {isPinchingUi && !activeHold && <span>PINCH · DRAG/SCROLL</span>}
              {activeHold?.status === 'holding' && (
                <span>
                  {activeHold.label} · {remainingSec}s
                </span>
              )}
              {activeHold?.status === 'cancelled' && <span>Released early · hold 5s</span>}
              {activeHold?.status === 'completed' && <span>Activated</span>}
              {settings.interaction.showCursorCoordinates && !activeHold && !isPinchingUi && (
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
