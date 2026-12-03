# Signal Breacher — System Architecture

> Deep technical reference covering simulation determinism, the dual WebGL2 SDF + NanoBanana sprite rendering pipeline, the live Art Asset Replacer Studio, procedural Web Audio synthesis, and FNV-1a checksummed persistence.

---

## 1. Design Philosophy & Layer Boundaries

**Signal Breacher** follows a strict layered architecture with zero dependency-injection bloat and clear separation between pure deterministic logic, GPU/2D presentation, procedural audio, and React shell state:

```
Domain (`src/domain/`)      --> Zero DOM/React pure rules, recipes, DAG research lattice
Engine (`src/engine/`)      --> Fixed-step simulation, LCG PRNG, 0-GC pools, SoA views
Assets (`src/assets/`)      --> 31-slot asset registry, manifest codec, SpriteAtlasLoader
Renderer (`src/renderer/`)  --> GLSL ES 3.00 WebGL2 instanced SDFs + Canvas 2D overlay/fallback
Audio (`src/audio/`)        --> Zero-dependency Web Audio synth with chromatic 35ms gate
Persistence (`src/persistence/`) --> 16:9 viewport math, v1->v2 migration, FNV-1a cloud envelope
UI (`src/ui/`)              --> Throttled (~16 Hz) React 19 HUD, overlays & Asset Studio
```

---

## 2. Deterministic Simulation & Gameplay Systems

### Core Defense & 6-Stage Encounter Director (`src/engine/signalBreacherEngine.ts`)
- **Logical Coordinate Space**: Fixed `960 × 540` (`16:9`), centered **Breach Core** at `(480, 270)`.
- **PRNG**: Deterministic 32-bit LCG guarantees identical spawn waves, boss cycles, level-up drafts, status procs, and generic fusions for any given seed.
- **Run Termination Conditions**:
  - `VICTORY`: Defeating the Stage 6 3-phase Sector Boss (**Nullifier Sovereign**).
  - `EXTRACTION`: Triggering early voluntary extraction via the Stage 3 Elite (**Aegis Warden**) defeat window or post-extraction checkpoint, banking at-risk shards without risking a loss.
  - `DEFEAT`: Core Integrity reaching `0`. Retains banked shards and all **Discovery Codex** entries while clearing temporary run build slots.

### Modular Combat & Irreversible Fusion (`src/domain/rogueliteContent.ts`)
- **Active Build Constraints**: `4` Active Weapon Slots + `2` Passive Modifier Slots (Operator **KARA // Salvager** swaps this to `3` Active / `3` Passive and lowers minimum fusion level to `Lv 1+`).
- **Payloads & Status Simulation**: Hits apply kinetic damage or elemental statuses (`shock` tether interrupt, `freeze` movement slow, `fire` floor zones, `corruption` armor shred against Armored Bastions).
- **Curated + Generic Fusion**: Combining two eligible leveled active weapons destroys both source slots and creates either a bespoke **Curated Evolution** (`Glacial Storm`, `Singularity Virus`, `Tesla Escorts`, `Cinder Barrage`, `Prism Annihilator`) or a stat-merged **Generic Hybrid** sharing both payload effects.

### Zero-GC Memory Discipline (`src/engine/shardPool.ts`)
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
     - Pass 1: Fullscreen obsidian `40px` vector grid (`#0B0E14` / `#07090E` High-Contrast) + radial Breach Core glow.
     - Pass 2: Instanced SDF shapes (Squares, Hexagons, Triangles, Diamonds, Breach Core, Boss Sovereign, Projectiles/Mines) with crisp inner cores, rims, and shock/damage tinting.
     - Pass 3: Instanced FX primitives (expanding shockwaves, chain-lightning segments, cursor reticle).
   - Automatic full **Canvas 2D Fallback** engages seamlessly when WebGL2 context creation is unavailable.

---

## 4. Art Asset Replacer Studio (`src/assets/`)

- **`assetPackRegistry.ts`**: Declares `31` strongly typed `AssetSlotId` definitions grouped across `Core & Arena` (7), `Threats & Boss` (7), `Operators` (4), and `Arsenal & Evolutions` (13).
- **`SpriteAtlasLoader` (`spriteAtlasLoader.ts`)**: Loads default PNGs or custom data-URLs/remote URLs into cached `HTMLImageElement` / offscreen canvas drawables. Already-transparent PNGs pass through unchanged (corner alpha probe `< 24`), while opaque uploads flagged with `chromaKeyBlack: true` automatically run an edge-BFS flood-fill alpha keyer to strip black studio backgrounds cleanly.
- **Per-Slot & Manifest Controls**: Upload local images via `FileReader`, paste URLs/Data-URIs, force individual slots back to `Vector SDF`, or export/import entire pack configurations as JSON manifests persisted to `localStorage`.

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
