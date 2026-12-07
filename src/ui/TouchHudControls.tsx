import React from 'react';
import { UI_CHROME_PATHS } from './TacticalControls';

interface TouchHudControlsProps {
  readyRatio: number;
  cooldownRemaining: number;
  holdChargeRatio: number;
  isHolding: boolean;
  onHoldStart: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onHoldEnd: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

/**
 * Ergonomic mobile Hold-to-Overclock reactor dial backed by `ui_touch_oc_pad.png`.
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
  const radius = 25;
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
        className={`pointer-events-auto relative w-[78px] h-[78px] sm:w-[88px] sm:h-[88px] rounded-full flex items-center justify-center touch-none transition-transform cursor-pointer ${
          isHolding
            ? 'scale-95 drop-shadow-[0_0_18px_rgba(245,158,11,0.75)]'
            : ready
              ? 'drop-shadow-[0_0_14px_rgba(245,158,11,0.45)]'
              : 'opacity-90 drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)]'
        }`}
      >
        <img
          src={UI_CHROME_PATHS.touchOcPad}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 w-full h-full object-contain select-none transition ${
            ready || isHolding ? 'brightness-115' : 'grayscale-[25%] brightness-90'
          }`}
        />
        <svg viewBox="0 0 68 68" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
          <circle
            cx="34"
            cy="34"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="3.5"
          />
          <circle
            cx="34"
            cy="34"
            r={radius}
            fill="none"
            stroke={holdChargeRatio > 0.02 ? '#FDE68A' : ready ? '#F59E0B' : '#38BDF8'}
            strokeWidth={holdChargeRatio > 0.02 ? '4.5' : '3.5'}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center leading-none font-telemetry">
          <span
            className={`text-[10px] font-extrabold tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
              isHolding || ready ? 'text-amber-300' : 'text-slate-200'
            }`}
          >
            {statusText}
          </span>
          <span className="text-[8px] text-slate-400 mt-0.5 uppercase tracking-wider">
            {isHolding ? 'SURGE' : 'PRESS'}
          </span>
        </div>
      </button>
    </div>
  );
};
