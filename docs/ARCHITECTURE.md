# Signal Breacher — System Architecture

> Deep technical reference covering simulation determinism, the dual WebGL2 SDF + NanoBanana sprite rendering pipeline, the live Art Asset Replacer Studio, procedural Web Audio synthesis, and FNV-1a checksummed persistence.

---

## 1. Design Philosophy & Layer Boundaries

**Signal Breacher** follows a strict layered architecture with zero dependency-injection bloat and clear separation between pure deterministic logic, GPU/2D presentation, procedural audio, and React shell state:

```
Utils (`src/utils/`)         --> Pure math/angle lerp, colors, LCG PRNG, safe storage helpers
Domain (`src/domain/`)       --> Zero DOM/React pure rules, recipes, DAG lattice, story & swarm specs
Effects (`src/effects/`)     --> 0-GC EffectsManager (256 particles, 64 shockwaves, 96 arcs, trauma, hitstop)
Engine (`src/engine/`)       --> Fixed-step simulation, LCG PRNG, 0-GC pools, Escort/Swarm AI, SoA views
Shaders (`src/shaders/`)     --> GLSL ES 3.00 shaders & 4 tunable presets (Obsidian, Neon, CRT, Void)
Themes (`src/themes/`)       --> CV-calibrated 4-theme registry (--sb-* tokens, GL uniforms, 2D palette)
Decorations (`src/decorations/`) --> Orbital station props with SPR/SDF fallback & layer ordering
Assets (`src/assets/`)       --> 37-slot asset registry, manifest codec, SpriteAtlasLoader
Renderer (`src/renderer/`)   --> GLSL ES 3.00 WebGL2 instanced SDFs (512 FX slots) + Canvas 2D overlay
Audio (`src/audio/`)         --> Music Flow 10-track OST streamer, AudioAssetBank SFX/stingers & synth fallback
I18n (`src/i18n/`)           --> Type-safe EN/ES/FR/DE UI & Story Beat localization
Persistence (`src/persistence/`) --> Settings, shader/music prefs, v1->v2 migration, FNV-1a Cloud Save v2
Editor (`src/editor/`)       --> 4-tab In-Game Studio (Assets, Decor, Shaders, Sandbox) + ModPack v2
UI (`src/ui/`)               --> Throttled (~16 Hz) React 19 HUD, modals & live decoration placement
```

---

## 2. Deterministic Simulation & Gameplay Systems

### Core Defense & 6-Stage Swarm Director (`src/engine/signalBreacherEngine.ts`, `src/engine/swarmSimulation.ts`)
- **Logical Coordinate Space**: Fixed `1280 × 720` (`16:9`), centered **AEGIS-9 Breach Core** at `(640, 360)`.
- **Story Beats & Swarm Choreography**: Skippable Sector 1–6 Story Beat transmissions (`src/domain/storyContent.ts`), contextual Level-Up comms, *Galaga* Bezier entry → formation hold → telegraphed dive squads (`src/domain/swarmPatterns.ts`), and interceptable enemy **Void Plasma Bolts**.
- **PRNG**: Deterministic 32-bit LCG guarantees identical spawn waves, boss cycles, level-up drafts, status procs, and generic fusions for any given seed.
- **Run Termination Conditions**:
  - `VICTORY`: Defeating the Stage 6 3-phase Sector Boss (**Nullifier Sovereign**).
  - `EXTRACTION`: Triggering early voluntary extraction via the Stage 3 Elite (**Aegis Warden**) defeat window or post-extraction checkpoint, banking at-risk shards without risking a loss.
  - `DEFEAT`: Core Integrity reaching `0`. Retains banked shards and all **Discovery Codex** entries while clearing temporary run build slots.

### Modular Combat & Irreversible Fusion (`src/domain/rogueliteContent.ts`)
- **Active Build Constraints**: `4` Active Weapon Slots + `2` Passive Modifier Slots (Operator **KARA // Salvager** swaps this to `3` Active / `3` Passive and lowers minimum fusion level to `Lv 1+`).
- **Payloads & Status Simulation**: Hits apply kinetic damage or elemental statuses (`shock` tether interrupt, `freeze` movement slow, `fire` floor zones, `corruption` armor shred against Armored Bastions).
- **Curated + Generic Fusion**: Combining two eligible leveled active weapons destroys both source slots and creates either a bespoke **Curated Evolution** (`Glacial Storm`, `Singularity Virus`, `Tesla Escorts`, `Cinder Barrage`, `Prism Annihilator`) or a stat-merged **Generic Hybrid** sharing both payload effects.

- **`EffectsManager` (`src/effects/effectsManager.ts`) & Escort AI (`src/engine/swarmSimulation.ts`)**: All hit-stop, camera trauma, shockwaves, lightning arcs, floating combat texts, and a **256-slot zero-GC radial particle ring buffer** live in `EffectsManager`, packed into WebGL2 (`MAX_FX = 512`, additive `aFxKind = 3`) and 2D fallback passes. Swarm units smoothly orient via `lerpAngle` toward flight vectors or Core center, while **Escort Drones** (`updateEscortDroneSlot`) dynamically look toward nearby threats/Void Bolts or rotate to face **AEGIS-9**'s Core center `(640, 360)`.
- **240-Slot Shard Ring Buffer**: Pre-allocated typed-slot pool handles dropped Amber Shards, magnetic cursor vacuum acceleration, and `35ms` chromatic audio gating without per-frame allocations.
- **128-Slot Projectile/Mine/Zone Pool**: Reuses fixed slots for `Rail Darts`, armed `Null Mines`, and `Fire Zones`.

---

## 3. Dual Rendering Pipeline & Asset Switcher

**Signal Breacher** supports instant hot-swapping between two visual pipelines at runtime (from either the HUD `SPR`/`SDF` toggle, the Title screen badge, or the **Art Asset Replacer Studio**):

1. **NanoBanana Sprite Mode (`artMode: 'nanobanana_sprites'`)**
   - Renders the custom circuit-board arena backdrop (`arena_backdrop.png`) and mapped sprites from `public/assets/nanobanana/*.png` (or any overridden custom URL / uploaded local image) via `CanvasOverlayRenderer` with per-entity rotation, alpha fade, and hit-flash overlays.
   - `WebGL2InstancedSignalRenderer` automatically skips Pass-2 SDF instances for any entity whose sprite slot is active and loaded, preserving Pass-1 grid/vignette atmosphere and Pass-3 additive shockwaves, lightning arcs, and the dual cursor reticle.

2. **Procedural Vector SDF Mode (`artMode: 'procedural_sdf'`)**
   - Renders `<= 3` GPU draw calls using custom `GLSL ES 3.00` instanced Signed Distance Field shaders with premultiplied alpha blending:
     - Pass 1: Theme-driven fullscreen vector grid (`Command Carbon #0E0F11 / #151619` by default) + radial Breach Core glow.
     - Pass 2: Instanced SDF shapes (Squares, Hexagons, Triangles, Diamonds, Breach Core, Boss Sovereign, Projectiles/Mines) with crisp inner cores, rims, and shock/damage tinting.
     - Pass 3: Instanced FX primitives (expanding shockwaves, chain-lightning segments, cursor reticle).
   - Automatic full **Canvas 2D Fallback** engages seamlessly when WebGL2 context creation is unavailable.

---

## 4. In-Game Studio, 37 Assets, Shaders, Decorations & Music (`src/assets/`, `src/editor/`, `src/shaders/`, `src/decorations/`, `src/audio/`)

- **`assetPackRegistry.ts`**: Declares `37` strongly typed `AssetSlotId` definitions with relative `./assets/nanobanana/...` paths (normalizing legacy `/assets/` manifests) grouped across `Core & Arena` (7), `Threats & Boss` (8), `Operators` (5), `Arsenal & Evolutions` (13), and `Decorations` (4).
- **`InGameEditorOverlay` (`src/editor/`)**: 4-tab studio combining **Assets**, **Decorations** (live click-to-place stage targeting + scale/rotation/layer controls), **Shaders & FX** (4 GLSL presets + live uniform sliders), and **Audio & Sandbox** (soundtrack style switcher, mood tester, and VFX/squad test triggers), backed by `modPackCodec.ts` (`version: 2` Mod Pack JSON export/import with `v1` manifest compatibility).
- **`MusicEngine` (`src/audio/musicEngine.ts`) & `AudioAssetBank` (`src/audio/audioAssetBank.ts`)**: Streams the **10-track Music Flow Original Soundtrack** (`public/assets/audio/ost/*.mp3`) dynamically by mood (`title`, `combat`, `boss`, `critical`, `summary` by outcome, and `credits`) or via the manual **10-Track OST Jukebox** in Credits & Studio, alongside 20 decoded low-latency weapon/event buffers (`stingers/*.mp3`, `sfx/*.mp3`) with seamless procedural Web Audio synthesis fallback (`Cyber Synthwave`, `Retro Arcade`, `Deep Ambient`).

---

## 5. Audio, HUD Throttling & Save Integrity

- **Throttled React Snapshots**: The simulation loop runs inside `requestAnimationFrame`, whereas React HUD snapshots update at `~16 Hz` (`60ms` interval) or on state phase transitions — avoiding React reconciliation bottlenecks during 144 FPS combat.
- **Procedural Audio (`src/audio/synthAudio.ts`)**: Generates oscillator + envelope cues directly via `AudioContext`, enforcing `35ms` chromatic scale escalation on shard pickups and `45ms` gating on scanner pulse ticks.
- **Persistence & Cloud Save v2 (`src/persistence/`)**:
  - `settingsStore.ts` enforces strict `16:9` aspect containment (`fitAspect16By9`) and migrates legacy `signal_breacher_profile_v1` saves non-destructively into `v2` by computing exact `round(baseCost * 1.45^L)` refunds into `walletShards`.
  - `cloudSaveBridge.ts` wraps exported profiles in an **FNV-1a checksummed** JSON envelope, validates tampered imports, migrates `v1` envelopes automatically, and evaluates 8 roguelite Achievements.

---

## 6. Research Lattice Consolidation Note (Legacy v1 -> v2)

As part of the roguelite redesign (`REDESIGN_AUDIT.md`, now consolidated here), the flat 30s shard-farm timer and 64-node numeric tree were retired in favor of:
- Core Integrity defense across 6 escalating stages + Nullifier Sovereign boss.
- A **20-node Radial Research Lattice** (`Arsenal`, `Fusion`, `Operators`, `Firewall Research`) focused on unlocking mechanics, operators, and bounded baseline calibration.
- Full 100% shard refund migration for all existing `v1` profiles and cloud exports.

---

## 7. Android Capacitor Runtime & Touch Controls (`android/`, `src/input/`)

- **Touch Input State Machine (`src/input/touchControlController.ts`)**: Distinguishes primary touch aiming drags from press-and-hold Overclock charging so initial touch down moves the scanner without unintended Overclock discharge, while sustaining contact (`0.28s` charge threshold) engages `setOverclockHoldActive(true)` for continuous Overclock surging and `+28%` shard magnet focus.
- **2-Thumb Reactor Pad (`src/ui/TouchHudControls.tsx`)**: Renders a bottom-right radial SVG hold pad with independent pointer capture so one thumb steers while the other holds Overclock (toggleable in Settings via `Auto` / `Always Show` / `Off`).
- **Compact Mobile HUD & Responsive Modals**: Hides desktop chrome buttons (`Studio` / `Art`) on compact mobile viewports (`< 920px` or touch mode) and omits desktop keycap prompts (`[Esc]`, `[Space]`, `[1]–[3]`) while stacking multi-column drawers cleanly.
- **Capacitor Android Wrapper (`capacitor.config.ts`, `android/`)**: Configures `sensorLandscape` lock + `VIBRATE` permission in `AndroidManifest.xml`, Signal Carbon (`#0E0F11`) adaptive icons/splash assets from `title_emblem.png`, edge-to-edge sticky immersive bars via `WindowInsetsControllerCompat` in `MainActivity.java`, and `@capacitor/app` hardware back-button routing.
