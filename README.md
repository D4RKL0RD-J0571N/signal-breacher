<div align="center">

<img src="docs/images/sb-banner.png" alt="Signal Breacher Obsidian Cyber-Roguelite Banner" width="100%" />

# SIGNAL BREACHER

**Cyber-Arcade Roguelite · Hybrid WebGL2 Instanced SDF & 37-Slot NanoBanana Sprite Pipeline · 4-Tab In-Game Studio · 4-Language Localization**

[![CI](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/ci.yml?branch=main&style=for-the-badge&logo=githubactions&label=CI)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/release.yml?style=for-the-badge&logo=github&label=Release)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/release.yml)
[![React 19](https://img.shields.io/badge/React-19-22D3EE?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7_Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/WebGL2-GLSL_ES_3.00_SDF-0EA5E9?style=for-the-badge&logo=webgl&logoColor=white)](#system-architecture)
[![Tests](https://img.shields.io/badge/Tests-27%2F27_node%3Atest-10B981?style=for-the-badge&logo=node.js&logoColor=white)](#verification--quality)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**Signal Breacher** is a standalone 2D cyber-arcade roguelite engineered for up to **144 FPS** gameplay in the browser. Command **Relay Station AEGIS-9** across six escalating orbital threat sectors against **Galaga-style void squadrons**, Armored Bastion phalanxes, Shard Harvesters, Void-Bolt Corruptor Spires, Wardens, and the 3-phase **Nullifier Sovereign** dreadnought — assembling constrained **4 Active / 2 Passive** attack builds through modular weapon drafts and irreversible mid-run **Fusions**.

Under the hood, Signal Breacher runs a **dual visual pipeline** that lets players toggle instantaneously between a custom **37-slot NanoBanana Sprite Pack** (managed inside a 4-tab **In-Game Studio** featuring custom PNG/URL overrides, orbital space decorations with live click-to-place stage positioning, 4 live WebGL2 shader presets + custom uniforms, procedural soundtrack switching + FX sandbox triggers, and portable **Mod Pack v2** JSON export/import) and a zero-sprite **3-draw-call WebGL2 Instanced GLSL ES 3.00 SDF Renderer** with automatic **Canvas 2D fallback**, **4-language (`EN` / `ES` / `FR` / `DE`) localization**, and **zero-dependency Web Audio API SFX & multi-style music synthesis**.

---

## Core Capabilities

| Subsystem | Capabilities |
| :--- | :--- |
| **Core Defense & Swarm AI** | `1280 × 720` (`16:9`) tactical orbital arena around **Relay Station AEGIS-9**, 6 wave stages with localized **Story Beats** & Level-Up comms (`EN/ES/FR/DE`), *Galaga*-style squadron arcs/holds/dives, smooth shortest-arc heading & Core-facing Escort Drone AI, interceptable **Void Plasma Bolts**, Stage 3 Extraction, and 3-phase **Nullifier Sovereign** boss fight. |
| **Modular Arsenal & Irreversible Fusion** | **8 base weapons**, **6 passive modifiers**, elemental payloads (`Shock`, `Freeze`, `Fire`, `Corruption` armor shred), constrained **4 Active / 2 Passive** slots, and **5 Curated Evolutions + Generic Hybrid Fusions** built via the mid-run Fusion Lab. |
| **Dual Art & Orbital Decorations** | Toggle instantaneously between the **37-slot NanoBanana Sprite Pack** (`public/assets/nanobanana/*.png`) and procedural **GLSL ES 3.00 Instanced SDF Shaders** (`<= 3` GPU draw calls), enriched with layered orbital props (`Relay Pylons`, `Nav Beacons`, `Hull Debris`, `Nebula Wisps`) supporting `below_grid`/`above_grid` placement and `SPR`/`SDF` parity. |
| **4-Tab In-Game Studio & Themes** | Live in-game editor uniting **Assets (`37` bespoke PNG slots, `0` placeholders)**, **Decorations** (live click-to-place stage cursor & transform sliders), **Shaders & Themes** (4 CV-calibrated color themes: `Command Carbon`, `Orbital Aerospace`, `Red Alert Reactor`, `Phosphor Terminal` + 4 GLSL presets & custom uniforms), **Audio & Sandbox** (3 procedural music styles, mood previews, combat FX triggers), and unified **Mod Pack v2** JSON export/import. |
| **4 Asymmetric Operators & 20-Node Lattice** | Play as **VEX**, **KARA**, **ZERO**, or **BASTION** — each with distinct build rules and drawbacks — paired with a persistent **20-node Radial Research Lattice** (`1.45^L` cost scaling) and **Discovery Codex**. |
| **Zero-GC Engine, Effects, OST, Android & Cloud v2** | Deterministic 32-bit LCG PRNG, **240-slot Shard Pool** + **256-slot GPU Particle Pool**, `35ms` chromatic SFX + **10-track Music Flow OST / 20 sliced Stingers & SFX** (`AudioAssetBank` + 3-style procedural Web Audio fallback + **Credits 10-Track OST Player**), `~16 Hz` throttled React HUD, **Capacitor Android** (`sensorLandscape`, immersive fullscreen, Drag-to-Aim + `0.28s` Hold-to-Overclock touch pad & haptics, compact mobile UI), `27/27` `node:test` specs, and **FNV-1a checksummed** Cloud Save v2. |

---

## Interface Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screen-title.png" alt="Title Screen and Operator Select" width="100%" />
      <br />
      <sub><strong>Title Shell & Asymmetric Operators</strong> — NanoBanana title crest, 4 distinct operator portraits, Overdrive toggle, and pipeline status badge.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screen-combat.png" alt="Active Core Defense Combat" width="100%" />
      <br />
      <sub><strong>Active Core Defense</strong> — Custom circuit arena backdrop, NanoBanana entity sprites, Overclock scanner ring, Top 3-column symmetric HUD, and peripheral loadout dock.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screen-assets-replacer.png" alt="Art Asset Replacer Studio" width="100%" />
      <br />
      <sub><strong>Art Asset Replacer Studio</strong> — Live global pipeline switch plus per-slot image upload, URL override, <code>Force SDF</code>, and JSON manifest import/export across all 37 slots.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screen-research-codex.png" alt="20-Node Radial Research Lattice" width="100%" />
      <br />
      <sub><strong>20-Node Radial Research Lattice</strong> — Persistent unlock branches (<em>Arsenal</em>, <em>Fusion</em>, <em>Operators</em>, <em>Firewall Research</em>) with prerequisite DAG gating.</sub>
    </td>
  </tr>
</table>

---

## System Architecture

> Full deep-dive technical specification: [**docs/ARCHITECTURE.md**](docs/ARCHITECTURE.md)

### 1. Simulation, Dual Renderer & Art Asset Pipeline

```mermaid
flowchart LR
    Engine["SignalBreacherEngine<br/>(Deterministic LCG + 0-GC Pools)"] -->|SoA RenderFrame| GL["WebGL2 Instanced Renderer<br/>(3-Pass GLSL ES 3.00 SDF)"]
    Engine -->|SoA RenderFrame| C2D["CanvasOverlayRenderer<br/>(2D Telemetry + Fallback)"]
    Engine -->|Throttled ~16Hz| HUD["React 19 HUD & Overlays<br/>(Title / Draft / Fusion / Studio)"]

    Studio["In-Game Studio<br/>(37 Slots, Decor, Shaders & Themes)"] -->|Overrides| Atlas["SpriteAtlasLoader<br/>(Edge-BFS Keying Cache)"]
    Atlas -->|Active Sprites| C2D
    HUD -->|SPR / SDF Toggle| Mode{artMode}
    Mode -->|nanobanana_sprites| Atlas
    Mode -->|procedural_sdf| GL

    Engine -->|35ms Chromatic Gate| Audio["SynthAudio<br/>(Procedural Web Audio API)"]
```

### 2. Roguelite Run Lifecycle, Drafts & Fusion Loop

```mermaid
flowchart TD
    Title["Title Shell<br/>(Choose Operator & Research Lattice)"] -->|"Enter Breach"| StageLoop["Active Run: Core Defense (S1–S6)<br/>Encounter Director & 0-GC Shards"]
    StageLoop -->|"XP Threshold"| Choice["Suspended Level-Up Draft<br/>(Pick 1 of 3 · Reroll · Salvage)"]
    Choice --> StageLoop
    StageLoop -->|"2+ Lv2+ Active Weapons (Lv1+ Kara)"| Fusion["Fusion Lab Modal<br/>(Curated Evolution or Generic Hybrid)"]
    Fusion --> StageLoop
    StageLoop -->|"Stage 3 Aegis Defeat"| Extract{"Risk or Extract?"}
    Extract -->|"Extract Now"| Summary["Run Summary & FNV-1a Save<br/>(Victory / Extraction / Defeat)"]
    Extract -->|"Push Stage 6 Boss"| Boss["Nullifier Sovereign<br/>(3-Phase Sector Boss)"]
    Boss -->|"Defeated"| Summary
    StageLoop -->|"Core Integrity = 0"| Summary
    Summary -->|"Spend Shards"| Lattice["20-Node Research Lattice<br/>& Discovery Codex"]
    Lattice --> Title
```

---

## NanoBanana Art Pack & 4-Tab In-Game Studio

Signal Breacher ships with **37 NanoBanana artwork assets** pre-bundled in [`public/assets/nanobanana/`](public/assets/nanobanana):

- **Core & Arena (`7` slots)**: `title_emblem`, `arena_backdrop`, `breach_core`, `data_shard`, `escort_drone`, `rail_dart`, `null_mine`
- **Threats & Boss (`8` slots)**: `enemy_square`, `enemy_hex`, `enemy_gold`, `enemy_corruptor`, `void_bolt`, `elite_aegis`, `elite_vortex`, `boss_nullifier`
- **Operators (`5` slots)**: `op_conductor`, `op_salvager`, `op_overclocker`, `op_architect`, `relay_ai`
- **Arsenal & Evolutions (`13` slots)**: All 8 base active weapons + 5 curated weapon fusions (`evo_glacial_storm`, `evo_singularity_virus`, `evo_tesla_escorts`, `evo_cinder_barrage`, `evo_prism_annihilator`)
- **Decorations (`4` slots)**: `decor_relay_pylon`, `decor_nav_beacon`, `decor_orbital_debris`, `decor_nebula_cloud`

### Hot-Swapping, Orbital Props & Mod Packs
1. **Instant Pipeline Toggle**: Click **`SPR` / `SDF`** in the top-right combat HUD (or the **ART** pill on Title) to swap instantaneously between NanoBanana sprites and WebGL2 SDF shaders.
2. **4-Tab Studio Editor (`STUDIO`)**: Open the **Studio Editor** from Title, Pause, or active HUD to edit **Assets (37 slots)**, **Decorations** (with **Place on Stage** live click-to-place coordinates), **Shaders & FX** presets/uniforms, and **Audio & Sandbox** triggers.
3. **Mod Pack v2 Export / Import**: Export or paste unified JSON bundles containing asset overrides, orbital decorations, shader configuration, and soundtrack style (backward-compatible with `v1` manifests).

---

## Quick Start

### Prerequisites
- **Node.js `>= 20`** (`22` recommended) and **`npm`**

### Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/D4RKL0RD-J0571N/signal-breacher.git
cd signal-breacher

# 2. Install dependencies
npm install

# 3. Start Vite dev server (http://localhost:5173)
npm run dev
```

> Tip: Append `?autostart=1` (`http://localhost:5173/?autostart=1`) to launch directly into an active run for rapid gameplay or renderer testing.

---

## Available Scripts & Verification

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `5173`. |
| `npm run lint` | Run strict TypeScript static typecheck (`tsc --noEmit`). |
| `npm test` | Execute all deterministic `node:test` suites via `tsx --test`. |
| `npm run build` | Typecheck and compile the optimized Vite production bundle into `dist/`. |
| `npm run preview` | Preview the built production bundle locally on port `4173`. |
| `npm run package:release` | Package `dist/`, `README.md`, and `LICENSE` into `release/Signal-Breacher-v<version>-Web.zip` + `SHA256SUMS.txt`. |
| `npm run package:itch` | Build relative-path `./` bundle and package root-level `index.html` into `release/Signal-Breacher-v<version>-Itchio.zip` for itch.io HTML5 upload. |
| `npm run package:portable` | Build an unpacked runnable folder `release/Signal-Breacher-v<version>-Portable/` + `.zip` with one-click Windows (`.bat`) & macOS/Linux (`.sh`) local servers. |
| `npm run android:sync` | Build `dist/` and sync web assets & plugins into the Capacitor `android/` project. |
| `npm run package:android` | Copy compiled Android debug APK (`android/app/build/outputs/apk/debug/app-debug.apk`) into `release/` with SHA-256 digest. |
| `npm run package:all` | Build production `dist/` and generate `Web`, `Portable`, `Itchio`, and (if built) `Android-debug.apk` artifacts + combined `SHA256SUMS.txt`. |

> **Android APK Build**: After running `npm run android:sync`, compile a debug APK via `cd android && ./gradlew assembleDebug` (Windows: `.\gradlew.bat assembleDebug`). Requires JDK 21 and Android SDK 36 (`ANDROID_HOME`).

### Verification & Quality

Every push and pull request to `main` runs automated verification via [`.github/workflows/ci.yml`](.github/workflows/ci.yml):
- **`tsc --noEmit`**: Zero TypeScript errors under strict mode.
- **`27/27` Deterministic Unit Tests** across `6` test suites:
  - [`src/domain/breachDomain.test.ts`](src/domain/breachDomain.test.ts) — 20-node DAG integrity, `1.45^L` cost scaling, XP & fusion validation
  - [`src/domain/storyAndSwarm.test.ts`](src/domain/storyAndSwarm.test.ts) — Sector 1–6 Story Beats, pause gate, Galaga wave transitions, Void Bolt interception
  - [`src/engine/signalBreacherEngine.test.ts`](src/engine/signalBreacherEngine.test.ts) — 240-slot 0-GC pool reuse, seeded LCG determinism, status effects, defeat/victory resolution, mid-run fusion
  - [`src/persistence/persistence.test.ts`](src/persistence/persistence.test.ts) — Strict `16:9` aspect containment, `v1 -> v2` 100% shard refund migration, FNV-1a checksum round-trip & tamper rejection, 8 achievements, and touch controls sanitization
  - [`src/assets/assetPackRegistry.test.ts`](src/assets/assetPackRegistry.test.ts) — Complete 37-slot entity/operator/arsenal/decoration coverage and JSON manifest import/export validation
  - [`src/utils/foundationAndEditor.test.ts`](src/utils/foundationAndEditor.test.ts) — Math/angle wrap/PRNG helpers, EN/ES/FR/DE i18n parity, 256-slot `EffectsManager`, Shader presets, Decorations & Mod Pack v2/v1 codec, Escort Drone orientation AI, CV `ThemeRegistry` & color separation, Music Flow OST & SFX registry checks, and `TouchControlController` + Hold-to-Overclock charge loop

---

## Releases & Integrity Verification

Tagged releases (`v*`) automatically build, verify, archive, and publish standalone web bundles via [`.github/workflows/release.yml`](.github/workflows/release.yml):

1. Download `Signal-Breacher-vX.Y.Z-Web.zip` and `SHA256SUMS.txt` from [GitHub Releases](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases).
2. Verify checksum integrity before serving or extracting:

```powershell
# Windows PowerShell
Get-FileHash .\Signal-Breacher-v1.0.0-Web.zip -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

```bash
# Linux / macOS
sha256sum -c SHA256SUMS.txt
```

---

<details>
<summary><strong>Repository Structure</strong> (click to expand)</summary>

```text
signal-breacher/
├── .github/workflows/
│   ├── ci.yml                        # Lint, deterministic test suite & Vite build CI
│   └── release.yml                   # Tag-triggered zip packaging & GitHub Release workflow
├── android/                          # Capacitor Android project (sensorLandscape, immersive UI, icons)
├── docs/
│   ├── ARCHITECTURE.md               # Deep technical architecture & redesign spec
│   └── images/
│       ├── sb-banner.png             # 1280x640 README hero banner
│       ├── screen-title.png          # Title shell & operator portraits
│       ├── screen-combat.png         # Active gameplay with NanoBanana sprites
│       ├── screen-assets-replacer.png# 37-slot In-Game Studio Asset Replacer
│       └── screen-research-codex.png # 20-node Radial Research Lattice
├── public/
│   └── assets/
│       ├── audio/                    # 10 mastered Music Flow OST songs, 6 stingers & 14 SFX clips
│       └── nanobanana/               # 37 pre-bundled PNG sprites, portraits, props & icons
├── scripts/
│   └── package-release.mjs           # Cross-platform zip packager & SHA-256 generator
├── src/
│   ├── assets/                       # 37 AssetSlotDefs, manifest codec, SpriteAtlasLoader
│   ├── audio/
│   │   ├── audioAssetBank.ts         # Zero-GC Web Audio buffer decoder & round-robin SFX bank
│   │   ├── musicEngine.ts            # Hybrid Music Flow OST streamer + 3-style procedural sequencer
│   │   ├── ostRegistry.ts            # 10-track OST, stinger & round-robin SFX asset registry
│   │   └── synthAudio.ts             # Sampled + procedural Web Audio SFX dispatcher (35ms gate)
│   ├── decorations/                  # Orbital space prop registry & SPR/SDF renderer
│   ├── domain/                       # RunPhase, 20-node Lattice, content, storyContent, swarmPatterns
│   ├── editor/                       # 4-tab In-Game Studio (Assets, Decor, Shaders, Sandbox) + ModPack v2
│   ├── effects/                      # EffectsManager (256-slot 0-GC particles, shockwaves, trauma, hitstop)
│   ├── engine/                       # Deterministic simulation, boss, swarmSimulation & shardPool
│   ├── i18n/                         # Type-safe EN/ES/FR/DE dictionaries & I18nProvider
│   ├── input/                        # TouchControlController (drag-to-aim & Hold-to-Overclock state machine)
│   ├── persistence/                  # Settings, KeyBindings, v1->v2 migration & FNV-1a Cloud Save v2
│   ├── renderer/                     # WebGL2 instanced renderer & Canvas 2D overlay/fallback
│   ├── shaders/                      # Modular GLSL ES 3.00 shaders & 4 tunable visual presets
│   ├── themes/                       # CV-calibrated 4-theme registry (--sb-* CSS tokens & GL uniforms)
│   ├── utils/                        # Pure math, angle wrap, hex/rgba colors, LCG PRNG, storage & tests
│   └── ui/                           # Throttled (~16 Hz) React 19 HUD & modal overlays
│   ├── index.css
│   └── main.tsx
├── index.html
├── LICENSE
├── package.json
├── tsconfig.json
└── vite.config.ts
```

</details>

---

## License

Released under the [MIT License](LICENSE) © 2026 [D4RKL0RD-J0571N](https://github.com/D4RKL0RD-J0571N).
