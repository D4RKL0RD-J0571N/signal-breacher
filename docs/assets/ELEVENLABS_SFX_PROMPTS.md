# Signal Breacher v2.0 — Complete ElevenLabs Sound Effects Remake Guide

> [!TIP]
> **Recommended ElevenLabs SFX Settings (`elevenlabs.io/sound-effects`):**
> - **Looping:** `OFF` for every one-shot SFX & Stinger below
> - **Prompt Influence:** `0.50`–`0.60` (keeps tight dry transients without ambient mud)
> - **Duration Slider:** Set **`0.5s`** for rapid combat shots & hits, **`0.7s`–`1.2s`** for heavy explosions/alarms, and **`1.2s`–`2.2s`** for event stingers
> - **Mastering:** Once you download raw `.mp3` clips into `public/assets/audio/sfx/` and `public/assets/audio/stingers/`, let me know and I will batch-trim silence (`< 5ms` attack latency), fade tails cleanly, normalize peaks (`-1.5 dBFS` / `-14 LUFS`), and run an audio waveform audit.

---

## 1. New v2.0 Citadel, Paint & Chaos SFX (`public/assets/audio/sfx/*.mp3`) — *5 New Clips*

| Filename | ElevenLabs Duration | ElevenLabs Prompt *(copy-paste directly)* |
| :--- | :--- | :--- |
| `turret_shot.mp3` | `0.5s` | `Dry studio sci-fi auto-turret laser pulse, ultra-short 120ms crisp metallic bolt click followed by tight punchy mid-bass thump and immediate silence, arcade shooter SFX, no reverb.` |
| `beam_hum.mp3` | `0.5s` | `Focused futuristic plasma beam slice, quick 250ms high-tech harmonic laser zap sweeping upward slightly then cutting cleanly to silence, dry studio arcade SFX, no room echo.` |
| `mortar_blast.mp3` | `0.7s` | `Compact heavy orbital siege mortar detonation, tight punchy sub-bass thud at attack followed by crispy metallic shrapnel crackle, clean 350ms decay to silence, sci-fi arcade SFX.` |
| `paint_lock.mp3` | `0.5s` | `Sharp tactical cyber radar lock-on chirp, two rapid crystalline high-tech sonar pings rising quickly in 150ms, crisp dry HUD telemetry chime, no background noise.` |
| `chaos_overclock.mp3` | `0.9s` | `Massive sci-fi reactor overclock EMP discharge, fast 150ms rising electric turbine charge snapping into deep chesty sub-bass shockwave and bright shimmering synth zap, tight studio mix.` |

---

## 2. Remade Core Arsenal & Overclock SFX (`public/assets/audio/sfx/*.mp3`) — *7 Files*

One base file per event. [`AudioAssetBank`](../../src/audio/audioAssetBank.ts) adds per-hit pitch jitter (`±3–6%`) so rapid-fire weapons don't machine-gun. Optional `_v2` variants are no longer used; if you ever add one, register it in `AUDIO_SFX_URLS` for round-robin.

| Primary & Variant Files | ElevenLabs Duration | ElevenLabs Prompt |
| :--- | :--- | :--- |
| `overclock_blast.mp3` | `0.8s` | `Punchy cybernetic capacitor shockwave pulse, crisp electric arc snap layered over tight 180ms sub-bass drop and metallic ring, dry arcade VFX, fast clean decay.` |
| `rail_dart_shot.mp3` | `0.5s` | `High-velocity electromagnetic railgun dart shot, sharp supersonic whip crack and mechanical breech snap in 120ms, futuristic hyper-tight arcade projectile SFX, zero reverb.` |
| `arc_zap.mp3` | `0.5s` | `High-voltage Tesla coil lightning arc snap, brittle electric spark crackle with bright sharp cyan transient in 140ms, dry sci-fi weapon SFX, instant silence after hit.` |
| `cryo_shatter.mp3` | `0.6s` | `Supercooled digital ice crystal shatter burst, brisk glassy high-frequency crystalline fracture followed by cold sub-chime tail in 280ms, clean sci-fi arcade impact.` |
| `null_mine_detonate.mp3` | `0.7s` | `Tactical sci-fi proximity mine blast, brief metallic magnetic arming tick immediately detonating into deep punchy shaped-charge thump and crunchy sparks, tight dry mix.` |
| `void_bolt_intercept.mp3` | `0.5s` | `Energy shield deflecting hostile plasma projectile, snappy iridescent glass-plasma ricochet zing with crisp midrange snap in 130ms, clean arcade defense SFX.` |
| `story_comms.mp3` | `0.5s` | `Orbital military radio squelch confirmation beep, two clean warm digital telemetry synth blips in 150ms with subtle analog radio click, dry sci-fi UI comms sound.` |

---

## 3. Newly Wired Core, Threat & UI System SFX (`public/assets/audio/sfx/*.mp3`) — *6 New Dedicated Slots*

> Newly wired in [`ostRegistry.ts`](../../src/audio/ostRegistry.ts) & [`synthAudio.ts`](../../src/audio/synthAudio.ts) so every synthesized combat/UI cue can now use real studio MP3s too!

| Filename | ElevenLabs Duration | ElevenLabs Prompt |
| :--- | :--- | :--- |
| `shatter.mp3` | `0.5s` | `Clean geometric neon polyhedron destruction pop, punchy 120ms hollow digital crunch and light shimmering glass pixel burst, lightweight enemy kill confirmation SFX, dry studio mix.` |
| `core_hit.mp3` | `0.6s` | `Armored spacecraft hull shield taking heavy blunt laser impact, deep warning metallic thud with brief dull electric overload fizzle in 240ms, dry impactful damage SFX.` |
| `core_critical.mp3` | `0.7s` | `Urgent spacecraft low-integrity double warning beep, two tense crisp high-contrast cybernetic alarm synth tones stepping downward in 350ms, clean bridge telemetry alert.` |
| `corruptor_drain.mp3` | `0.6s` | `Hostile viral hacking siphon tether pulse, eerie low warbling bass buzz sawtooth downward sweep with digital glitch sputter in 280ms, ominous sci-fi hazard SFX.` |
| `elite_spawn.mp3` | `0.9s` | `Menacing sci-fi orbital mini-boss warp-in arrival, deep brassy sub-bass horn swell rising into tense radar ping over 500ms, dry clean arcade boss warning cue.` |
| `upgrade_purchase.mp3` | `0.5s` | `Satisfying futuristic cyber-module socket lock-in sound, crisp mechanical click instantly followed by bright upward harmonic crystal chime in 220ms, clean sci-fi UI purchase SFX.` |

---

## 4. Event Stingers (`public/assets/audio/stingers/*.mp3`) — *6 Remakable Stingers*

| Filename | ElevenLabs Duration | ElevenLabs Prompt |
| :--- | :--- | :--- |
| `level_up.mp3` | `1.2s` | `Heroic cyber-arcade level up synth fanfare stinger, bright fast upward four-note neon arpeggio chord with clean shimmering cybernetic chime tail, energetic game UI jingle.` |
| `fusion_evo.mp3` | `1.6s` | `Futuristic weapon synthesis Reactor Fusion evolution stinger, swirling magnetic harmonic power-up locking into a triumphant deep bass drop and radiant crystalline major chord.` |
| `boss_phase.mp3` | `1.5s` | `Intense cyberpunk boss phase transition shock stinger, deep dystopian mechanical synth alarm chord bending downward with heavy armored door slam, dramatic sci-fi stinger.` |
| `extraction_open.mp3` | `1.4s` | `Sci-fi orbital extraction beacon activation stinger, rising hopeful warm analog synth triad with crisp radar telemetry shimmer, clean arcade relief cue.` |
| `victory.mp3` | `2.2s` | `Triumphant retro-futuristic synthwave mission victory fanfare, crisp booming synth brass resolution chord with soaring sparkly neon arpeggio flourish, uplifting game win stinger.` |
| `defeat.mp3` | `2.0s` | `Sci-fi orbital relay power-down failure stinger, somber cascading low analog synth chord slowing and powering down into deep quiet bass fade, clean game over cue.` |
