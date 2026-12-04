# Signal Breacher — Final Showcase, Narrative, 1280×720 Pacing, Galaga Swarm AI & itch.io Design Spec

**Date:** 2026-12-03  
**Branch:** `game_polish_and_design`  
**Goal:** Elevate Signal Breacher for final showcase and itch.io HTML5 web deployment by adding a cohesive space-station narrative with interactive Story Beats, expanding the logical arena to `1280×720` with slower wave-based pacing, upgrading enemy AI to *Galaga*/*Spacewar* squadron patterns with interceptable Void Plasma Bolts, generating new NanoBanana game & storefront assets, and ensuring itch.io relative-path packaging.

---

## 1. Narrative World & Micro-Dialogue ("Relay Station AEGIS-9")

### Setting & Factions
- **Station:** **Relay Station AEGIS-9**, an orbital frontier communications and quantum telemetry vault guarding the deep-space signal corridor.
- **Breach Core & Uplink:** The central **Breach Core** is AEGIS-9's Quantum Reactor; the player's cursor acts as the **Orbital Defense Uplink** (`Pulse Scanner` & `Overclock`); **Amber Data Shards** are fractured station telemetry.
- **Operators:** `VEX // Conductor`, `KARA // Salvager`, `ZERO // Overclocker`, and `BASTION // Architect` serve as AEGIS-9's defense commanders.
- **Threat:** The **Nullifier Armada** — rogue machine/void swarm units (`Swarm Packets`, `Armored Bastions`, `Shard Harvesters`, `Corruptor Spires`, `Aegis/Vortex Wardens`) led by the **Nullifier Sovereign**.

### Data-Driven Registry (`src/domain/storyContent.ts`)
- Pure TypeScript definitions (`StoryBeatState`, `StoryDialogueLine`, `CommsSnippet`) with zero DOM/React imports.
- **Interactive Story Beats:** Triggered on Sector 1–6 entry (`pendingStoryBeat` inside `SignalBreacherEngine`). Pauses simulation deterministically until dismissed (`Space` / `Enter` / `Click` / `Skip`). Respects `settings.skipStoryBeats` and `storyBeatsEnabled` flag (default `false` in headless tests).
- **Level-Up & Summary Comms:** `pickLevelUpComms` provides contextual 1-line Operator reactions inside `LevelChoiceModal` (prioritizing Core critical `<35%`, Boss active, Fusion ready, or Operator sector lines). `pickRunDebriefComms` provides outcome-specific closing transmissions (`VICTORY`, `EXTRACTION`, `DEFEAT`) in `RunSummaryOverlay`.
- **UI & Audio:** `src/ui/StoryBeatOverlay.tsx` renders speaker portrait (`SpriteAtlasLoader` or SDF SVG fallback), callsign, line progress, and skip controls, paired with `comms_blip` in `SynthAudio`.

---

## 2. `1280×720` Tactical Arena, Wave Pacing & Galaga Swarm AI

### Arena & Shaders
- Expand `ARENA_WIDTH = 1280`, `ARENA_HEIGHT = 720`, `CORE_X = 640`, `CORE_Y = 360`, `CORE_RADIUS = 30` in `src/renderer/rendererTypes.ts`.
- Parameterize `BACKDROP_VS`, `BACKDROP_FS`, `INSTANCE_VS`, and `FX_VS` in `src/renderer/webgl2SignalRenderer.ts` using `uniform vec2 uArenaSize` instead of hardcoded `960.0`/`540.0`.
- Update `CanvasOverlayRenderer` `9:16` Shorts Safe Guide to `405px` wide at `720px` height.
- Calibrate tactical zoom-out feel: base `Pulse Scanner` radius `60`, `Arc Relay` radius `142`, `vacuumRadius` base `124`, Drone orbit `215` (`185` for Tesla Escorts), Corruptor orbit `255`, Boss orbit `250`/`205`.

### Wave Pacing (`ENCOUNTER_STAGES`)
- Extend sector durations to `60s / 65s / 70s / 70s / 75s` (Boss `105s`) with spaced squadron launch intervals (`4.2s` down to `3.5s`, Boss `5.2s`) and slightly slower straight-line baseline speeds (`square: 34`, `hex: 21`).

### Squadron Patterns & Point-Defense Bolts (`src/domain/swarmPatterns.ts` & `src/engine/swarmSimulation.ts`)
- Pre-allocated 0-GC `NodeSlot` choreography fields + `PendingSquadSpawnSlot` queue (`MAX_PENDING_SPAWNS = 24`) spawn staggered ships along shared flight paths:
  1. `galaga_arc_dive` (`square` wings of 3–6): Cubic Bézier `entry_curve` → `formation_hold` sway → `0.75s` dashed `dive_telegraph` → sinusoidal `dive_attack` at `1.45x` speed.
  2. `phalanx_wedge` (`hex` + flanking `square`s): Steady armored radial siege wedge.
  3. `slingshot_raid` (`gold` Harvesters): *Spacewar*-style banked figure-8 slingshot sweeps evading the cursor while siphoning shards.
  4. `orbital_pylon` (`corruptor` Spires): Wider `255px` orbital drift charging Core tethers and firing slow interceptable **Void Plasma Bolts** (`ptype = 3`).
  5. `warden_escort` (`elite_aegis`, `elite_vortex`, `boss_nullifier`): Elites patrol mid-orbit accompanied by 3-ship escort wings and fire bolt fans; Boss summons 4-ship flanking wings and radial bolt salvos across 3 phases.
- **Interceptable Void Plasma Bolts (`ptype = 3`):** `MAX_PROJECTILES` expanded to `192`. Player `Pulse Scanner`, `Overclock`, `Nova`, `Aura`, `Escort Drones`, `Rail Darts`, and `Null Mines` intercept bolts mid-air for `+1` combo and a `bolt_intercept` cue.
- **Flight Trails & Telegraphs:** Pre-allocated 4-point trail history renders tapered flight trails and dashed dive-telegraph lines (respecting `reducedMotion`).

---

## 3. NanoBanana Media Pack & itch.io Packaging

- **Relative URLs:** Set `base: './'` in `vite.config.ts`, update all `ASSET_SLOT_DEFINITIONS` (`33` slots) in `src/assets/assetPackRegistry.ts` to `./assets/nanobanana/...`, and normalize legacy `/assets/nanobanana/...` overrides on sanitize/import.
- **New NanoBanana Assets:**
  - `public/assets/nanobanana/void_bolt.png` (chroma-keyed enemy plasma bolt)
  - `public/assets/nanobanana/relay_ai_portrait.png` (AEGIS-9 Core AI comms portrait)
  - `public/assets/nanobanana/arena_backdrop.png` (dark deep-space orbital relay station deck)
  - `docs/itch/cover-630x500.png` and `docs/itch/banner-960x240.png`
- **itch.io Packaging:** Add `--itch` mode to `scripts/package-release.mjs` (`npm run package:itch`) outputting `release/Signal-Breacher-v<version>-Itchio.zip` with `index.html` and `assets/` at the zip root, plus `docs/itch/ITCH_IO_PAGE.md`.
