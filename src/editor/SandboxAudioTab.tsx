import React from 'react';
import type { MusicMood, MusicStyleId } from '../audio/musicEngine';
import type { OstTrackDef, OstTrackId } from '../audio/ostRegistry';
import { useI18n } from '../i18n/i18n';
import { OstJukeboxWidget } from '../ui/OstJukeboxWidget';

interface SandboxAudioTabProps {
  musicStyle: MusicStyleId;
  musicVolume: number;
  isActiveRun: boolean;
  activeOstTrack: OstTrackDef;
  isManualOst: boolean;
  ostPaused: boolean;
  onChangeMusicStyle: (style: MusicStyleId) => void;
  onChangeMusicVolume: (vol: number) => void;
  onPreviewMood: (mood: MusicMood) => void;
  onSelectOstTrack: (trackId: OstTrackId) => void;
  onToggleOstPlayPause: () => void;
  onStepOstTrack: (delta: -1 | 1) => void;
  onResumeAutoMood: () => void;
  onTriggerSandbox: (kind: 'shockwave' | 'shatter' | 'wing' | 'bolts') => void;
}

export const SandboxAudioTab: React.FC<SandboxAudioTabProps> = ({
  musicStyle,
  musicVolume,
  isActiveRun,
  activeOstTrack,
  isManualOst,
  ostPaused,
  onChangeMusicStyle,
  onChangeMusicVolume,
  onPreviewMood,
  onSelectOstTrack,
  onToggleOstPlayPause,
  onStepOstTrack,
  onResumeAutoMood,
  onTriggerSandbox,
}) => {
  const { t } = useI18n();

  const styles: ReadonlyArray<{ id: MusicStyleId; label: string }> = [
    { id: 'music_flow_ost', label: t('musicFlowOst') },
    { id: 'cyber_synthwave', label: t('musicCyberSynthwave') },
    { id: 'retro_arcade', label: t('musicRetroArcade') },
    { id: 'deep_ambient', label: t('musicDeepAmbient') },
  ];

  const moods: readonly MusicMood[] = ['title', 'combat', 'boss', 'critical', 'credits'];

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg border border-[var(--sb-border-accent)] bg-[var(--sb-surface-alt)] space-y-3">
        <div className="font-mono text-[11px] font-bold text-[var(--sb-accent)] uppercase tracking-wider">
          {t('settingsMusicStyle')}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {styles.map((s) => (
            <button
              key={s.id}
              type="button"
              tabIndex={-1}
              data-testid={`studio-music-${s.id}`}
              onClick={() => onChangeMusicStyle(s.id)}
              className={`px-3 py-2 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                musicStyle === s.id
                  ? 'border-[var(--sb-accent)] bg-[var(--sb-secondary-soft)] text-[var(--sb-accent)]'
                  : 'border-[var(--sb-border)] bg-[var(--sb-bg)] text-[var(--sb-text-secondary)] hover:border-[var(--sb-text-muted)]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <label className="block space-y-1.5">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-[var(--sb-text-secondary)]">{t('settingsMusicVolume')}</span>
            <span className="text-[var(--sb-accent)] tabular-nums">{Math.round(musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={musicVolume}
            onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
            className="w-full sb-range"
          />
        </label>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] text-[var(--sb-text-muted)] mr-1">Preview Mood:</span>
          {moods.map((m) => (
            <button
              key={m}
              type="button"
              tabIndex={-1}
              onClick={() => onPreviewMood(m)}
              className="px-2.5 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-elevated)] hover:border-[var(--sb-accent)] font-mono text-[10px] uppercase text-[var(--sb-text)] cursor-pointer"
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <OstJukeboxWidget
        activeTrack={activeOstTrack}
        isManualSelection={isManualOst}
        isPaused={ostPaused}
        compact
        onSelectTrack={onSelectOstTrack}
        onTogglePlayPause={onToggleOstPlayPause}
        onStepTrack={onStepOstTrack}
        onResumeAutoMood={onResumeAutoMood}
      />

      <div className="p-3 rounded-lg border border-purple-500/30 bg-[var(--sb-surface-alt)] space-y-2.5">
        <div className="font-mono text-[11px] font-bold text-purple-300 uppercase tracking-wider">
          Live Effects &amp; Swarm Sandbox
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onTriggerSandbox('shockwave')}
            className="px-3 py-2 rounded-lg border border-[var(--sb-border-accent)] bg-[var(--sb-secondary-soft)] hover:opacity-90 font-mono text-[11px] text-[var(--sb-accent)] cursor-pointer"
          >
            Test Shockwave
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onTriggerSandbox('shatter')}
            className="px-3 py-2 rounded-lg border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 font-mono text-[11px] text-amber-200 cursor-pointer"
          >
            Test Shatter Burst
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={!isActiveRun}
            onClick={() => onTriggerSandbox('wing')}
            className="px-3 py-2 rounded-lg border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 disabled:opacity-40 font-mono text-[11px] text-emerald-200 cursor-pointer"
          >
            Spawn Galaga Wing
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={!isActiveRun}
            onClick={() => onTriggerSandbox('bolts')}
            className="px-3 py-2 rounded-lg border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 disabled:opacity-40 font-mono text-[11px] text-rose-200 cursor-pointer"
          >
            Spawn Void Bolts
          </button>
        </div>
        {!isActiveRun && (
          <div className="text-[10px] font-mono text-[var(--sb-text-muted)]">
            Start a run to spawn live Galaga wings and Void Bolts in the arena.
          </div>
        )}
      </div>
    </div>
  );
};
