import React from 'react';
import { OST_TRACKS, type OstTrackDef, type OstTrackId } from '../audio/ostRegistry';

interface OstJukeboxWidgetProps {
  activeTrack: OstTrackDef;
  isManualSelection: boolean;
  isPaused: boolean;
  compact?: boolean;
  onSelectTrack: (trackId: OstTrackId) => void;
  onTogglePlayPause: () => void;
  onStepTrack: (delta: -1 | 1) => void;
  onResumeAutoMood: () => void;
}

/**
 * Reusable interactive 10-track Music Flow OST player shared between Credits and Studio.
 */
export const OstJukeboxWidget: React.FC<OstJukeboxWidgetProps> = ({
  activeTrack,
  isManualSelection,
  isPaused,
  compact = false,
  onSelectTrack,
  onTogglePlayPause,
  onStepTrack,
  onResumeAutoMood,
}) => {
  return (
    <div
      data-testid="ost-jukebox"
      className="p-3 rounded-lg border border-[var(--sb-border-accent)] bg-[var(--sb-surface-alt)] space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--sb-accent)]">
            Signal Breacher OST · Music Flow ({OST_TRACKS.length} Tracks)
          </div>
          <div className="font-mono text-xs font-bold text-[var(--sb-text)] truncate">
            #{activeTrack.trackNumber} {activeTrack.title}{' '}
            <span className="text-[var(--sb-text-muted)] font-normal">
              ({activeTrack.contextLabel} · {activeTrack.durationLabel})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[10px]">
          <button
            type="button"
            tabIndex={-1}
            data-testid="ost-prev-btn"
            onClick={() => onStepTrack(-1)}
            className="px-2 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-elevated)] hover:border-[var(--sb-accent)] text-[var(--sb-text)] cursor-pointer"
          >
            PREV
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="ost-play-pause-btn"
            onClick={onTogglePlayPause}
            className="px-2.5 py-1 rounded border border-[var(--sb-accent)] bg-[var(--sb-accent)] text-[var(--sb-accent-contrast)] font-bold cursor-pointer"
          >
            {isPaused ? 'PLAY' : 'PAUSE'}
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="ost-next-btn"
            onClick={() => onStepTrack(1)}
            className="px-2 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-elevated)] hover:border-[var(--sb-accent)] text-[var(--sb-text)] cursor-pointer"
          >
            NEXT
          </button>
          {isManualSelection && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="ost-auto-btn"
              onClick={onResumeAutoMood}
              className="px-2 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] hover:border-[var(--sb-accent)] text-[var(--sb-text-muted)] hover:text-[var(--sb-text)] cursor-pointer"
            >
              AUTO
            </button>
          )}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 sm:grid-cols-2 gap-1.5 ${
          compact ? 'max-h-36 overflow-y-auto sb-scroll pr-1' : ''
        }`}
      >
        {OST_TRACKS.map((track) => {
          const selected = activeTrack.id === track.id;
          return (
            <button
              key={track.id}
              type="button"
              tabIndex={-1}
              data-testid={`ost-track-${track.id}`}
              onClick={() => onSelectTrack(track.id)}
              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border text-left transition cursor-pointer ${
                selected
                  ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)] text-[var(--sb-accent)]'
                  : 'border-[var(--sb-border)] bg-[var(--sb-bg)]/85 text-[var(--sb-text-secondary)] hover:border-[var(--sb-border-strong)]'
              }`}
            >
              <span className="font-mono text-[11px] truncate">
                <span className="opacity-70 mr-1.5">{track.trackNumber}.</span>
                <span className="font-semibold">{track.title}</span>
              </span>
              <span className="font-mono text-[10px] opacity-75 shrink-0 tabular-nums">
                {track.contextLabel} · {track.durationLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
