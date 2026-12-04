// Zero-dependency Web Audio Buffer Preloader & Round-Robin Playback Bank
import { AUDIO_SFX_URLS, AUDIO_STINGER_URLS } from './ostRegistry';

/**
 * Decodes short SFX & musical stinger buffers once on unlock for instant zero-stutter triggers.
 */
export class AudioAssetBank {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly roundRobin = new Map<string, number>();
  private startedPreload = false;

  /** Lazily fetches and decodes all registered SFX & stinger MP3 assets. */
  preload(ctx: AudioContext): void {
    if (this.startedPreload || typeof window === 'undefined' || typeof fetch === 'undefined') return;
    this.startedPreload = true;

    const allEntries = [
      ...Object.values(AUDIO_SFX_URLS).flat(),
      ...Object.values(AUDIO_STINGER_URLS).flat(),
    ];
    for (const url of allEntries) {
      void this.decodeUrl(ctx, url);
    }
  }

  private async decodeUrl(ctx: AudioContext, url: string): Promise<void> {
    try {
      const resp = await fetch(url);
      if (!resp.ok) return;
      const arr = await resp.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arr);
      this.buffers.set(url, decoded);
    } catch {
      // Offline/headless fallback uses procedural SynthAudio cleanly
    }
  }

  /**
   * Plays a decoded SFX or stinger buffer using round-robin variant selection.
   * Returns true if a buffer played, false if the caller should fall back to synth.
   */
  playSample(
    ctx: AudioContext,
    eventKey: string,
    peakGain: number,
    jitter = 0.04
  ): boolean {
    if (peakGain <= 0.001) return false;
    const urls = AUDIO_SFX_URLS[eventKey] ?? AUDIO_STINGER_URLS[eventKey];
    if (!urls || urls.length === 0) return false;

    const idx = this.roundRobin.get(eventKey) ?? 0;
    this.roundRobin.set(eventKey, (idx + 1) % urls.length);

    const chosenUrl = urls[idx];
    const buf = this.buffers.get(chosenUrl) ?? this.buffers.get(urls[0]);
    if (!buf) return false;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (jitter > 0) {
      src.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * jitter;
    }
    const gain = ctx.createGain();
    gain.gain.value = peakGain;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    return true;
  }
}
