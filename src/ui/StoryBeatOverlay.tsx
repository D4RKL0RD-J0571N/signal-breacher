import React from 'react';
import type { ArtRenderMode, AssetSlotId } from '../assets/assetPackRegistry';
import type { StoryBeatState } from '../domain/storyContent';
import { useI18n } from '../i18n/i18n';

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
 * Interactive skippable tactical radio transmission modal shown between Sector waves.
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
      className="absolute inset-0 z-30 flex items-end justify-center p-2.5 sm:px-4 sm:pb-10 select-none"
      style={{ backgroundColor: 'color-mix(in srgb, var(--sb-bg) 58%, transparent)' }}
      data-testid="story-beat-overlay"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className="w-full max-w-2xl max-h-[88%] overflow-y-auto sb-scroll rounded-xl border bg-[var(--sb-surface)] p-3 sm:p-4 shadow-2xl"
        style={{ borderColor: `${line.accentHex}70` }}
      >
        <div className="flex items-center justify-between gap-2 mb-2 border-b border-[var(--sb-border)] pb-1.5">
          <div className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--sb-accent)]">
            {storyBeat.title}
          </div>
          <div className="text-[11px] font-mono text-[var(--sb-text-muted)] tabular-nums">
            COMMS {storyBeat.lineIndex + 1}/{storyBeat.lines.length}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-lg border bg-[var(--sb-bg)] shrink-0 flex items-center justify-center overflow-hidden"
            style={{ borderColor: `${line.accentHex}66` }}
          >
            {portraitSrc ? (
              <img
                src={portraitSrc}
                alt={line.callsign}
                className="w-full h-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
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

          <div className="flex-1 min-w-0">
            <div
              className="text-xs font-mono font-bold tracking-wider mb-1"
              style={{ color: line.accentHex }}
            >
              {line.callsign}
            </div>
            <p className="text-sm leading-relaxed text-[var(--sb-text)]">{line.text}</p>
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-end gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="story-skip-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onSkip();
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-text-muted)] text-[var(--sb-text-secondary)] font-mono text-xs cursor-pointer"
          >
            {formatTouchAwareLabel(t('storySkip'), showKeyboardHints)}
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="story-next-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onAdvance();
            }}
            className="px-4 py-1.5 rounded-lg bg-[var(--sb-accent)] hover:bg-[var(--sb-accent-hover)] text-[var(--sb-accent-contrast)] font-bold text-xs cursor-pointer"
          >
            {formatTouchAwareLabel(isLastLine ? t('storyEngage') : t('storyNext'), showKeyboardHints)}
          </button>
        </div>
      </div>
    </div>
  );
};
