import React, { useEffect, useId } from 'react';
import { useOS } from '../state/OSContext';
import { useHoldEngine } from './HoldEngine';

interface HoldActionProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  label: string;
  onActivate: () => void;
  showInlineBadge?: boolean;
  children: React.ReactNode;
}

/**
 * Primary CURVEOS interaction primitive.
 * Requires a continuous 5.0-second forefinger hold (press-hold, hover-dwell, OR live camera hand tracking)
 * before activating, preventing accidental spatial selections.
 */
export const HoldAction: React.FC<HoldActionProps> = ({
  label,
  onActivate,
  showInlineBadge = true,
  className = '',
  disabled,
  children,
  ...rest
}) => {
  const id = useId();
  const { settings } = useOS();
  const { beginHold, cancelHold, registerTarget, activeHold } = useHoldEngine();

  useEffect(() => {
    return registerTarget(id, label, onActivate, Boolean(disabled));
  }, [id, label, onActivate, disabled, registerTarget]);

  const isDwell = settings.interaction.triggerMode === 'hover-dwell';
  const isThisHolding = activeHold?.id === id && activeHold.status === 'holding';
  const pct = isThisHolding ? Math.round(activeHold.progress * 100) : 0;
  const rem = isThisHolding
    ? ((activeHold.durationMs - activeHold.elapsedMs) / 1000).toFixed(1)
    : null;

  const start = () => {
    if (disabled) return;
    beginHold(id, label, onActivate);
  };

  const stop = (reason: 'left' | 'released') => {
    cancelHold(id, reason);
  };

  return (
    <button
      {...rest}
      type={rest.type ?? 'button'}
      disabled={disabled}
      data-hold-target="true"
      data-hold-id={id}
      aria-label={`${label} (hold 5 seconds to activate)`}
      title={`${label} — hold 5.0s (${isDwell ? 'hover dwell / hand' : 'press & hold'})`}
      className={`hold-target ${isThisHolding ? 'is-holding' : ''} ${className}`}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.stopPropagation();
        if (!isDwell) start();
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        if (!isDwell) stop('released');
      }}
      onPointerLeave={() => stop('left')}
      onPointerEnter={() => {
        if (isDwell) start();
      }}
      onPointerCancel={() => stop('released')}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          stop('released');
        }
      }}
    >
      {children}
      {isThisHolding && (
        <>
          <span className="hold-target-fill" style={{ width: `${pct}%` }} aria-hidden="true" />
          {showInlineBadge && settings.interaction.showHoldReadout && rem && (
            <span className="hold-target-badge" aria-hidden="true">
              {rem}s
            </span>
          )}
        </>
      )}
    </button>
  );
};
