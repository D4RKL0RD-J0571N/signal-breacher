import React from 'react';

interface TouchHudControlsProps {
  readyRatio: number;
  cooldownRemaining: number;
  holdChargeRatio: number;
  isHolding: boolean;
  onHoldStart: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onHoldEnd: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

/**
 * Ergonomic mobile Hold-to-Overclock reactor pad with circular charge & recharge telemetry.
 */
export const TouchHudControls: React.FC<TouchHudControlsProps> = ({
  readyRatio,
  cooldownRemaining,
  holdChargeRatio,
  isHolding,
  onHoldStart,
  onHoldEnd,
}) => {
  const ready = readyRatio >= 0.999;
  const activeRatio = holdChargeRatio > 0.02 ? holdChargeRatio : readyRatio;
  const radius = 29;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, activeRatio)));

  const statusText = isHolding
    ? ready
      ? holdChargeRatio > 0.02
        ? 'CHARGE'
        : 'FIRE!'
      : `${cooldownRemaining.toFixed(1)}s`
    : ready
      ? 'HOLD OC'
      : `${cooldownRemaining.toFixed(1)}s`;

  return (
    <div
      data-testid="touch-hud-controls"
      className="absolute right-3 bottom-3 z-20 flex flex-col items-end gap-1 pointer-events-none select-none"
    >
      <button
        type="button"
        tabIndex={-1}
        data-testid="touch-overclock-pad"
        aria-label="Hold to charge and sustain Overclock Pulse"
        onPointerDown={onHoldStart}
        onPointerUp={onHoldEnd}
        onPointerCancel={onHoldEnd}
        onContextMenu={(e) => e.preventDefault()}
        className={`pointer-events-auto relative w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full flex items-center justify-center touch-none transition-transform cursor-pointer shadow-xl ${
          isHolding
            ? 'scale-95 bg-[var(--sb-accent)]/25 border-2 border-[var(--sb-accent)]'
            : ready
              ? 'bg-[var(--sb-surface)]/92 border border-[var(--sb-accent)]/70'
              : 'bg-[var(--sb-surface)]/85 border border-[var(--sb-border)]'
        }`}
      >
        <svg viewBox="0 0 68 68" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
          <circle
            cx="34"
            cy="34"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.10)"
            strokeWidth="4"
          />
          <circle
            cx="34"
            cy="34"
            r={radius}
            fill="none"
            stroke={holdChargeRatio > 0.02 ? '#FBBF24' : 'var(--sb-accent)'}
            strokeWidth={holdChargeRatio > 0.02 ? '5' : '3.5'}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center leading-none font-mono">
          <span
            className={`text-[11px] font-extrabold tracking-tight ${
              isHolding || ready ? 'text-[var(--sb-accent)]' : 'text-[var(--sb-text-secondary)]'
            }`}
          >
            {statusText}
          </span>
          <span className="text-[9px] text-[var(--sb-text-muted)] mt-0.5">
            {isHolding ? 'SURGE' : 'PRESS'}
          </span>
        </div>
      </button>
    </div>
  );
};
