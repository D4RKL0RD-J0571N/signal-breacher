import React from 'react';
import type { ArtRenderMode, AssetSlotId } from '../assets/assetPackRegistry';
import type { StoryBeatState } from '../domain/storyContent';
import { useI18n } from '../i18n/i18n';
import { TacticalActionButton, UI_CHROME_PATHS } from './TacticalControls';

interface StoryBeatOverlayProps {
  storyBeat: StoryBeatState;
  artMode: ArtRenderMode;
  showKeyboardHints?: boolean;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onAdvance: () => void;
  onSkip: () => void;
}

/** Strips trailing desktop key hints (e.g. `[Space]`) when running on touch screens. */
function formatTouchAwareLabel(label: string, showKeyboardHints: boolean): string {
  return showKeyboardHints ? label : label.replace(/\s*\[[^\]]+\]/g, '').trim();
}

/**
 * Interactive skippable tactical radio transmission deck framed by `ui_comms_panel.png`.
 */
export const StoryBeatOverlay: React.FC<StoryBeatOverlayProps> = ({
  storyBeat,
  artMode,
  showKeyboardHints = true,
  getSlotSrc,
  onAdvance,
  onSkip,
}) => {
  const { t } = useI18n();
  const line = storyBeat.lines[storyBeat.lineIndex] ?? storyBeat.lines[0];
  if (!line) return null;

  const isLastLine = storyBeat.lineIndex + 1 >= storyBeat.lines.length;
  const portraitSrc =
    artMode === 'nanobanana_sprites' ? getSlotSrc(line.portraitSlot) : null;

  return (
    <div
      className="absolute inset-0 z-30 flex items-end justify-center p-2 sm:px-4 sm:pb-6 select-none"
      style={{ backgroundColor: 'color-mix(in srgb, var(--sb-bg) 64%, transparent)' }}
      data-testid="story-beat-overlay"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-[660px] max-h-[92%] flex flex-col gap-2">
        {/* Transmission header strip */}
        <div className="sb-plate sb-chamfer-sm px-3 py-1.5 flex items-center justify-between gap-2">
          <div className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sb-accent)] truncate">
            {storyBeat.title}
          </div>
          <div className="font-telemetry text-[11px] text-[var(--sb-text-muted)] tabular-nums shrink-0">
            COMMS {storyBeat.lineIndex + 1}/{storyBeat.lines.length}
          </div>
        </div>

        {/* Machined Dual-Window Google Flow Comms Panel (`ui_comms_panel.png` 1024x390) */}
        <div className="relative w-full aspect-[1024/390] min-h-[168px] drop-shadow-[0_18px_36px_rgba(0,0,0,0.85)]">
          {/* Left Portrait Hollow Dock */}
          <div
            className="absolute left-[10.8%] top-[14.5%] w-[21%] h-[70.5%] bg-[#05080f] flex items-center justify-center overflow-hidden"
            style={{ boxShadow: `inset 0 0 18px ${line.accentHex}30` }}
          >
            {portraitSrc ? (
              <img
                src={portraitSrc}
                alt={line.callsign}
                className="w-full h-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 36 36" className="w-11 h-11" aria-hidden="true">
                <polygon
                  points="18,3 31,10.5 31,25.5 18,33 5,25.5 5,10.5"
                  fill="none"
                  stroke={line.accentHex}
                  strokeWidth="2"
                />
                <circle cx="18" cy="18" r="5" fill={line.accentHex} fillOpacity="0.45" />
              </svg>
            )}
          </div>

          {/* Right Dialogue Hollow Viewport */}
          <div className="absolute left-[34.6%] right-[10.4%] top-[16.5%] bottom-[16.5%] bg-[#060a12]/94 px-3 sm:px-4 py-2 overflow-y-auto sb-scroll flex flex-col justify-center">
            <div
              className="font-display text-[11px] sm:text-xs font-extrabold tracking-[0.14em] uppercase mb-1"
              style={{ color: line.accentHex }}
            >
              {line.callsign}
            </div>
            <p className="font-ui text-xs sm:text-sm leading-relaxed text-[var(--sb-text)]">
              {line.text}
            </p>
          </div>

          <img
            src={UI_CHROME_PATHS.commsPanel}
            alt=""
            aria-hidden="true"
            className="pointer-events-none relative z-10 w-full h-full object-fill select-none"
          />
        </div>

        {/* Controls Footer */}
        <div className="flex items-center justify-end gap-2">
          <TacticalActionButton
            variant="tactical"
            dataTestId="story-skip-btn"
            onClick={onSkip}
            className="text-xs py-1 px-3"
          >
            {formatTouchAwareLabel(t('storySkip'), showKeyboardHints)}
          </TacticalActionButton>
          <TacticalActionButton
            variant="primary"
            dataTestId="story-next-btn"
            onClick={onAdvance}
            className="text-xs py-1 px-4"
          >
            {formatTouchAwareLabel(isLastLine ? t('storyEngage') : t('storyNext'), showKeyboardHints)}
          </TacticalActionButton>
        </div>
      </div>
    </div>
  );
};
