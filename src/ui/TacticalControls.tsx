import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/** Canonical relative asset paths for Google Flow Titanium UI Chrome plates (`public/assets/ui/`). */
export const UI_CHROME_PATHS = {
  hudPlate: './assets/ui/ui_hud_plate.png',
  radarBezel: './assets/ui/ui_radar_bezel.png',
  weaponSocket: './assets/ui/ui_weapon_socket.png',
  bossBarFrame: './assets/ui/ui_boss_bar_frame.png',
  sectorBadge: './assets/ui/ui_sector_badge.png',
  dropdownFrame: './assets/ui/ui_dropdown_frame.png',
  holocardFrame: './assets/ui/ui_holocard_frame.png',
  modalFrame: './assets/ui/ui_modal_frame.png',
  sliderTrack: './assets/ui/ui_slider_track.png',
  sliderThumb: './assets/ui/ui_slider_thumb.png',
  toggleFrame: './assets/ui/ui_toggle_frame.png',
  btnPrimary: './assets/ui/ui_btn_primary.png',
  btnTactical: './assets/ui/ui_btn_tactical.png',
  commsPanel: './assets/ui/ui_comms_panel.png',
  touchOcPad: './assets/ui/ui_touch_oc_pad.png',
} as const;

export type TacticalAccent = 'amber' | 'cyan' | 'rose' | 'emerald' | 'purple';

const ACCENT_HEX: Record<TacticalAccent, string> = {
  amber: '#f59e0b',
  cyan: '#38bdf8',
  rose: '#f43f5e',
  emerald: '#10b981',
  purple: '#c084fc',
};

function makeNineSliceStyle(
  src: string,
  slice: string,
  borderWidth: string,
  backgroundColor?: string
): React.CSSProperties {
  return {
    borderStyle: 'solid',
    borderWidth,
    borderImageSource: `url('${src}')`,
    borderImageSlice: slice,
    borderImageRepeat: 'stretch',
    backgroundColor,
  };
}

interface TacticalModalFrameProps {
  children: React.ReactNode;
  maxWidthClass?: string;
  accent?: TacticalAccent;
  className?: string;
}

/**
 * Heavy orbital command console modal wrapped cleanly with the 9-sliced `ui_modal_frame.png` titanium bezel.
 */
export const TacticalModalFrame: React.FC<TacticalModalFrameProps> = ({
  children,
  maxWidthClass = 'max-w-2xl',
  accent = 'amber',
  className = '',
}) => {
  const glowColor = ACCENT_HEX[accent];
  return (
    <div
      className={`relative w-full ${maxWidthClass} max-h-[94%] flex flex-col sb-chamfer-lg bg-[#080c14]/96 shadow-[0_24px_64px_rgba(0,0,0,0.86)] overflow-hidden ${className}`}
      style={{
        boxShadow: `0 24px 64px rgba(0,0,0,0.86), 0 0 28px ${glowColor}1a`,
      }}
    >
      <div className="relative z-10 flex-1 min-h-0 flex flex-col p-[10px] sm:p-[14px]">
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={makeNineSliceStyle(UI_CHROME_PATHS.modalFrame, '88 168 88 168', '14px 22px')}
      />
    </div>
  );
};

interface TacticalHoloCardProps {
  children: React.ReactNode;
  accentHex?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  dataTestId?: string;
  className?: string;
  as?: 'button' | 'div';
}

/**
 * Upgrade/Archive/Card vessel framed by the 9-sliced `ui_holocard_frame.png` amber/cyan casing.
 */
export const TacticalHoloCard: React.FC<TacticalHoloCardProps> = ({
  children,
  accentHex = '#38bdf8',
  onClick,
  dataTestId,
  className = '',
  as = 'button',
}) => {
  const frameStyle = makeNineSliceStyle(UI_CHROME_PATHS.holocardFrame, '96 146 106 146', '18px 14px 16px 14px');
  const inner = (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-2 h-8 opacity-45 blur-md transition-opacity group-hover:opacity-80"
        style={{ background: `radial-gradient(ellipse at top, ${accentHex}, transparent 72%)` }}
      />
      <div className="relative z-10 flex-1 flex flex-col justify-between pt-4 pb-3 px-3.5 sm:px-4">
        {children}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20" style={frameStyle} />
    </>
  );

  if (as === 'div') {
    return (
      <div
        data-testid={dataTestId}
        className={`group relative flex flex-col sb-chamfer bg-[#080c15]/95 overflow-hidden ${className}`}
        style={{ boxShadow: `0 12px 28px rgba(0,0,0,0.6), inset 0 0 22px ${accentHex}16` }}
      >
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      tabIndex={-1}
      data-testid={dataTestId}
      onClick={onClick}
      className={`group relative text-left flex flex-col sb-chamfer bg-[#080c15]/95 hover:brightness-115 active:translate-y-px transition overflow-hidden cursor-pointer ${className}`}
      style={{ boxShadow: `0 12px 28px rgba(0,0,0,0.6), inset 0 0 22px ${accentHex}18` }}
    >
      {inner}
    </button>
  );
};

interface TacticalActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'tactical' | 'danger';
  dataTestId?: string;
}

/**
 * Hardware-bezeled CTA button backed by `ui_btn_primary.png` / `ui_btn_tactical.png`.
 */
export const TacticalActionButton: React.FC<TacticalActionButtonProps> = ({
  variant = 'tactical',
  dataTestId,
  disabled,
  className = '',
  children,
  onClick,
  type = 'button',
  ...rest
}) => {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const chromeSrc = isPrimary ? UI_CHROME_PATHS.btnPrimary : UI_CHROME_PATHS.btnTactical;
  const slice = isPrimary ? '54 74 48 74 fill' : '44 62 44 62';
  const style: React.CSSProperties | undefined =
    isDanger || disabled
      ? undefined
      : {
          ...makeNineSliceStyle(
            chromeSrc,
            slice,
            isPrimary ? '8px 14px' : '7px 12px',
            isPrimary ? undefined : '#0d1420'
          ),
          ...(isPrimary
            ? {}
            : {
                backgroundImage:
                  'linear-gradient(180deg, rgba(38, 51, 72, 0.72) 0%, rgba(13, 19, 30, 0.94) 100%)',
              }),
        };

  return (
    <button
      type={type}
      tabIndex={-1}
      data-testid={dataTestId}
      disabled={disabled}
      style={style}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick?.(e);
      }}
      className={`sb-chamfer-sm inline-flex items-center justify-center gap-1.5 font-display font-extrabold tracking-[0.12em] uppercase transition ${
        disabled
          ? 'border border-slate-700/80 bg-slate-900/90 text-slate-500 cursor-not-allowed px-3 py-1.5'
          : isDanger
            ? 'border border-rose-500/60 bg-rose-950/75 hover:bg-rose-500/25 text-rose-200 px-3 py-1.5 cursor-pointer'
            : isPrimary
              ? 'text-amber-50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] hover:brightness-112 active:translate-y-px px-4 py-1 cursor-pointer'
              : 'text-slate-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] hover:text-amber-200 hover:brightness-120 active:translate-y-px px-3.5 py-1 cursor-pointer'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};

interface TacticalSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  label?: string;
  valueDisplay?: string;
  accentHex?: string;
  compact?: boolean;
  dataTestId?: string;
  ariaLabel?: string;
}

/**
 * Calibrated precision slider built from `ui_slider_track.png` and `ui_slider_thumb.png`.
 */
export const TacticalSlider: React.FC<TacticalSliderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  valueDisplay,
  accentHex = '#f59e0b',
  compact = false,
  dataTestId,
  ariaLabel,
}) => {
  const inputId = useId();
  const clamped = Math.max(min, Math.min(max, value));
  const span = Math.max(1e-6, max - min);
  const ratio = (clamped - min) / span;
  const thumbLeftPct = 12.2 + ratio * 75.6;

  return (
    <div
      className={compact ? 'space-y-1' : 'p-2 sb-plate sb-chamfer-sm space-y-1'}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {(label || valueDisplay) && (
        <div className="flex items-center justify-between gap-2 font-telemetry text-[11px]">
          <label htmlFor={inputId} className="text-[var(--sb-text)] truncate cursor-pointer">
            {label}
          </label>
          {valueDisplay && (
            <span className="font-bold tabular-nums shrink-0" style={{ color: accentHex }}>
              {valueDisplay}
            </span>
          )}
        </div>
      )}

      <div className={`relative w-full select-none ${compact ? 'h-6' : 'h-7'}`}>
        <img
          src={UI_CHROME_PATHS.sliderTrack}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[11.8%] right-[11.8%] top-[53%] h-[22%] bg-[#05080f]/92 overflow-hidden"
        >
          <div
            className="h-full transition-[width] duration-75"
            style={{
              width: `${(ratio * 100).toFixed(2)}%`,
              background: `linear-gradient(90deg, ${accentHex}aa 0%, ${accentHex} 100%)`,
              boxShadow: `0 0 10px ${accentHex}`,
            }}
          />
        </div>
        <img
          src={UI_CHROME_PATHS.sliderThumb}
          alt=""
          aria-hidden="true"
          style={{ left: `${thumbLeftPct.toFixed(2)}%` }}
          className="pointer-events-none absolute top-[62%] -translate-x-1/2 -translate-y-1/2 h-[88%] w-auto select-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] transition-transform duration-75"
        />
        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clamped}
          aria-label={ariaLabel ?? label}
          data-testid={dataTestId}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20 m-0"
        />
      </div>
    </div>
  );
};

interface TacticalToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  accent?: TacticalAccent;
  compact?: boolean;
  dataTestId?: string;
  className?: string;
}

/**
 * Hardware rocker switch wrapping `ui_toggle_frame.png` with an illuminated actuator inside its hollow slot.
 */
export const TacticalToggle: React.FC<TacticalToggleProps> = ({
  checked,
  onChange,
  label,
  accent = 'amber',
  compact = false,
  dataTestId,
  className = '',
}) => {
  const accentHex = ACCENT_HEX[accent];
  return (
    <label
      onPointerDown={(e) => e.stopPropagation()}
      className={`flex items-center justify-between gap-2.5 sb-plate sb-chamfer-sm cursor-pointer transition ${
        compact ? 'px-2.5 py-1.5' : 'p-2.5'
      } ${className}`}
      style={{ borderColor: checked ? `${accentHex}70` : undefined }}
    >
      <span className="font-ui text-xs text-[var(--sb-text)] leading-snug">{label}</span>
      <span
        className={`relative shrink-0 select-none ${compact ? 'w-12 h-[23px]' : 'w-[58px] h-7'}`}
      >
        <span
          aria-hidden="true"
          className="absolute inset-x-[20%] inset-y-[24%] rounded-full overflow-hidden transition-colors duration-150"
          style={{
            backgroundColor: checked ? `${accentHex}44` : '#05080f',
            boxShadow: checked ? `inset 0 0 8px ${accentHex}aa` : 'inset 0 0 6px rgba(0,0,0,0.9)',
          }}
        >
          <span
            className="absolute top-[12%] bottom-[12%] w-[48%] rounded-full transition-all duration-150"
            style={{
              left: checked ? '48%' : '4%',
              background: checked
                ? `linear-gradient(180deg, #fffbeb 0%, ${accentHex} 100%)`
                : 'linear-gradient(180deg, #475569 0%, #1e293b 100%)',
              boxShadow: checked ? `0 0 8px ${accentHex}` : 'none',
            }}
          />
        </span>
        <img
          src={UI_CHROME_PATHS.toggleFrame}
          alt=""
          aria-hidden="true"
          className="pointer-events-none relative z-10 w-full h-full object-fill select-none"
        />
        <input
          type="checkbox"
          data-testid={dataTestId}
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
      </span>
    </label>
  );
};

export interface TacticalSelectOption<T extends string = string> {
  id: T;
  label: string;
}

interface TacticalSelectProps<T extends string> {
  value: T;
  options: ReadonlyArray<TacticalSelectOption<T>>;
  onChange: (value: T) => void;
  label?: string;
  accent?: TacticalAccent;
  dataTestId?: string;
  className?: string;
}

/**
 * Custom Titanium selector framed by 9-sliced `ui_dropdown_frame.png` with viewport-aware portal menu.
 */
export function TacticalSelect<T extends string>({
  value,
  options,
  onChange,
  label,
  accent = 'amber',
  dataTestId,
  className = '',
}: TacticalSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [menuRect, setMenuRect] = useState<{
    left: number;
    top: number;
    width: number;
    openUp: boolean;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const activeOpt = options.find((opt) => opt.id === value) ?? options[0];
  const accentHex = ACCENT_HEX[accent];

  useEffect(() => {
    if (!open) return;
    const syncRect = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const spaceBelow = window.innerHeight - r.bottom;
      const estimatedH = Math.min(240, options.length * 34 + 12);
      const openUp = spaceBelow < estimatedH && r.top > estimatedH;
      setMenuRect({
        left: r.left,
        top: openUp ? r.top - 4 : r.bottom + 4,
        width: Math.max(r.width, 180),
        openUp,
      });
    };
    syncRect();

    const onDown = (ev: PointerEvent) => {
      const target = ev.target as Node | null;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        ev.stopPropagation();
        ev.stopImmediatePropagation();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', syncRect);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', syncRect);
    };
  }, [open, options.length]);

  const portalTarget =
    typeof document !== 'undefined'
      ? (document.fullscreenElement as HTMLElement | null) ?? document.body
      : null;

  return (
    <div className={`space-y-1.5 ${className}`} onPointerDown={(e) => e.stopPropagation()}>
      {label && <div className="font-telemetry text-[11px] text-[var(--sb-text)]">{label}</div>}
      <button
        ref={triggerRef}
        type="button"
        tabIndex={0}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-testid={dataTestId}
        onClick={(e) => {
          e.currentTarget.blur();
          setOpen((prev) => !prev);
        }}
        style={makeNineSliceStyle(
          UI_CHROME_PATHS.dropdownFrame,
          '68 106 68 88',
          '9px 26px 9px 18px',
          '#060a13'
        )}
        className="w-full min-h-[36px] text-left font-telemetry text-xs font-bold flex items-center justify-between transition hover:brightness-115 cursor-pointer"
      >
        <span className="truncate" style={{ color: accentHex }}>
          {activeOpt?.label ?? value}
        </span>
      </button>

      {open &&
        menuRect &&
        portalTarget &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              left: `${menuRect.left}px`,
              top: `${menuRect.top}px`,
              width: `${menuRect.width}px`,
              transform: menuRect.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 90,
            }}
            className="sb-plate sb-plate-accent sb-chamfer-sm max-h-60 overflow-y-auto sb-scroll p-1 shadow-[0_16px_40px_rgba(0,0,0,0.92)] space-y-0.5"
          >
            {options.map((opt) => {
              const selected = opt.id === value;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-testid={dataTestId ? `${dataTestId}-opt-${opt.id}` : undefined}
                  onClick={() => {
                    onChange(opt.id);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-1.5 text-left font-telemetry text-xs flex items-center justify-between gap-2 transition cursor-pointer ${
                    selected
                      ? 'bg-amber-500/20 text-amber-300 font-bold'
                      : 'text-slate-200 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && (
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 shadow-[0_0_6px_#f59e0b]" />
                  )}
                </button>
              );
            })}
          </div>,
          portalTarget
        )}
    </div>
  );
}
