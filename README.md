<div align="center">

<img src="docs/images/sb-banner.png" alt="Signal Breacher Obsidian Cyber-Roguelite Banner" width="100%" />

# SIGNAL BREACHER

**Cyber-Arcade Roguelite · Hybrid WebGL2 Instanced SDF & NanoBanana Sprite Pipeline · Live Art Asset Replacer Studio**

[![CI](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/ci.yml?branch=main&style=for-the-badge&logo=githubactions&label=CI)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/release.yml?style=for-the-badge&logo=github&label=Release)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/release.yml)
[![React 19](https://img.shields.io/badge/React-19-22D3EE?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7_Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![WebGL2](https://img.shields.io/badge/WebGL2-GLSL_ES_3.00_SDF-0EA5E9?style=for-the-badge&logo=webgl&logoColor=white)](#system-architecture)
[![Tests](https://img.shields.io/badge/Tests-15%2F15_node%3Atest-10B981?style=for-the-badge&logo=node.js&logoColor=white)](#verification--quality)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**Signal Breacher** is a standalone 2D cyber-arcade roguelite engineered for up to **144 FPS** gameplay in the browser. Defend the central **Breach Core** across six escalating threat stages against Swarm Packets, Armored Bastions, Shard Harvesters, Corruptor Spires, Wardens, and the 3-phase **Nullifier Sovereign** sector boss — assembling constrained **4 Active / 2 Passive** attack builds through modular weapon drafts and irreversible mid-run **Fusions**.

Under the hood, Signal Breacher runs a **dual visual pipeline** that lets players toggle instantaneously between a custom **31-slot NanoBanana Sprite Pack** (complete with a built-in **Art Asset Replacer Studio** for custom PNG uploads, URL overrides, per-slot SDF forcing, and JSON pack manifests) and a zero-sprite **3-draw-call WebGL2 Instanced GLSL ES 3.00 SDF Renderer** with automatic **Canvas 2D fallback** and **zero-dependency Web Audio API procedural synthesis**.

---

## Core Capabilities

| Subsystem | Capabilities |
| :--- | :--- |
| **Core Defense & Encounter Director** | `960 × 540` (`16:9`) tactical arena with central **Breach Core Integrity**, 6 wave stages, Stage 3 **Aegis Warden** early-extraction risk/reward window, Stage 5 **Vortex Warden**, and 3-phase **Nullifier Sovereign** boss fight. |
| **Modular Arsenal & Irreversible Fusion** | **8 base weapons**, **6 passive modifiers**, elemental payloads (`Shock`, `Freeze`, `Fire`, `Corruption` armor shred), constrained **4 Active / 2 Passive** slots, and **5 Curated Evolutions + Generic Hybrid Fusions** built via the mid-run Fusion Lab. |
| **Dual Art Pipeline (`SPR` ↔ `SDF`)** | Toggle instantaneously mid-combat or on the title screen between the **NanoBanana Sprite Pack** (`public/assets/nanobanana/*.png`) and procedural **GLSL ES 3.00 Instanced SDF Shaders** (`<= 3` GPU draw calls). |
| **Art Asset Replacer Studio** | In-game studio managing **31 categorized asset slots** with local file upload (`FileReader`), custom URL/Data-URI overrides, automatic edge-BFS black-to-alpha transparency keying, per-slot `Force SDF` switches, and JSON manifest export/import. |
| **4 Asymmetric Operators & 20-Node Lattice** | Play as **VEX**, **KARA**, **ZERO**, or **BASTION** — each with distinct build rules and drawbacks — paired with a persistent **20-node Radial Research Lattice** (`1.45^L` cost scaling) and **Discovery Codex**. |
| **Zero-GC Engine, Synth & Cloud Save v2** | Deterministic 32-bit LCG RNG, pre-allocated **240-slot Shard Ring Buffer** + 128-slot projectile pool, `35ms` chromatic Web Audio synthesizer, `~16 Hz` throttled React HUD updates, `15/15` `node:test` specs, and **FNV-1a checksummed** Cloud Save v2 with automatic `v1` 100% shard refund migration. |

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
      <sub><strong>Art Asset Replacer Studio</strong> — Live global pipeline switch plus per-slot image upload, URL override, <code>Force SDF</code>, and JSON manifest import/export across 31 slots.</sub>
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

    Studio["Art Asset Replacer Studio<br/>(31 Slots + JSON Manifest)"] -->|Overrides| Atlas["SpriteAtlasLoader<br/>(Edge-BFS Keying Cache)"]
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

## NanoBanana Art Pack & Asset Replacer Studio

Signal Breacher ships with all **31 NanoBanana artwork assets** pre-bundled in [`public/assets/nanobanana/`](public/assets/nanobanana):

- **Core & Arena (`7` slots)**: `title_emblem`, `arena_backdrop`, `breach_core`, `data_shard`, `escort_drone`, `rail_dart`, `null_mine`
- **Threats & Boss (`7` slots)**: `enemy_square`, `enemy_hex`, `enemy_gold`, `enemy_corruptor`, `elite_aegis`, `elite_vortex`, `boss_nullifier`
- **Operators (`4` slots)**: `op_conductor`, `op_salvager`, `op_overclocker`, `op_architect`
- **Arsenal & Evolutions (`13` slots)**: All 8 base active weapons + 5 curated weapon fusions (`evo_glacial_storm`, `evo_singularity_virus`, `evo_tesla_escorts`, `evo_cinder_barrage`, `evo_prism_annihilator`)

### Hot-Swapping & Custom Packs
1. **Instant Pipeline Toggle**: Click **`SPR` / `SDF`** in the top-right combat HUD (or click the **ART** pill on the Title Screen) to switch live between NanoBanana sprites and pure WebGL2 vector shaders at any moment.
2. **Per-Slot Replacement**: Open **Asset Replacer** from the bottom title dock to upload any local PNG/JPG/WebP image per slot, bind an external URL or `data:` URI, or click **`Force SDF`** on individual slots to keep specific units in vector geometry.
3. **Shareable Manifests**: Click **Export Manifest** / **Import Manifest** inside the studio to save or share custom art packs as portable JSON.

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

### Verification & Quality

Every push and pull request to `main` runs automated verification via [`.github/workflows/ci.yml`](.github/workflows/ci.yml):
- **`tsc --noEmit`**: Zero TypeScript errors under strict mode.
- **`15/15` Deterministic Unit Tests** across:
  - [`src/domain/breachDomain.test.ts`](src/domain/breachDomain.test.ts) — 20-node DAG integrity, `1.45^L` cost scaling, XP & fusion validation
  - [`src/engine/signalBreacherEngine.test.ts`](src/engine/signalBreacherEngine.test.ts) — 240-slot 0-GC pool reuse, seeded LCG determinism, status effects, defeat/victory resolution, mid-run fusion
  - [`src/persistence/persistence.test.ts`](src/persistence/persistence.test.ts) — Strict `16:9` aspect containment, `v1 -> v2` 100% shard refund migration, FNV-1a checksum round-trip & tamper rejection, 8 achievements
  - [`src/assets/assetPackRegistry.test.ts`](src/assets/assetPackRegistry.test.ts) — Complete 31-slot entity/operator/arsenal coverage and JSON manifest import/export validation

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
├── docs/
│   ├── ARCHITECTURE.md               # Deep technical architecture & redesign spec
│   └── images/
│       ├── sb-banner.png             # 1280x640 README hero banner
│       ├── screen-title.png          # Title shell & operator portraits
│       ├── screen-combat.png         # Active gameplay with NanoBanana sprites
│       ├── screen-assets-replacer.png# 31-slot Art Asset Replacer Studio
│       └── screen-research-codex.png # 20-node Radial Research Lattice
├── public/assets/nanobanana/         # 31 pre-bundled PNG sprites, portraits & icons
├── scripts/
│   └── package-release.mjs           # Cross-platform zip packager & SHA-256 generator
├── src/
│   ├── assets/
│   │   ├── assetPackRegistry.ts      # 31 AssetSlotDefs, overrides & JSON manifest codec
│   │   ├── assetPackRegistry.test.ts # Asset pack unit tests
│   │   └── spriteAtlasLoader.ts      # Async image loader + edge-BFS black-key filter
│   ├── audio/
│   │   └── synthAudio.ts             # Procedural Web Audio synthesizer (35ms throttle)
│   ├── domain/
│   │   ├── breachDomain.ts           # RunPhase, 20-node Research Lattice, BreachStatDomain
│   │   ├── breachDomain.test.ts
│   │   └── rogueliteContent.ts       # Attacks, passive mods, fusions, operators, stages
│   ├── engine/
│   │   ├── shardPool.ts              # 240-slot 0-GC ring buffer + magnetic vacuum
│   │   ├── signalBreacherEngine.ts   # Deterministic simulation, boss & combat systems
│   │   └── signalBreacherEngine.test.ts
│   ├── persistence/
│   │   ├── cloudSaveBridge.ts        # FNV-1a cloud envelope v2 & 8 Achievements
│   │   ├── persistence.test.ts
│   │   └── settingsStore.ts          # 16:9 aspect math, settings & v1->v2 migration
│   ├── renderer/
│   │   ├── canvasOverlayRenderer.ts  # 2D sprite pass, HUD telegraphs & 2D fallback
│   │   ├── rendererTypes.ts          # SoA views & RenderVisualOptions
│   │   └── webgl2SignalRenderer.ts   # GLSL ES 3.00 3-pass instanced SDF renderer
│   ├── ui/
│   │   ├── GameMenusOverlay.tsx      # Settings, Controls, Codex, Cloud Save, Asset Studio
│   │   ├── RadialUpgradeTreePanel.tsx# 20-node interactive SVG research lattice
│   │   ├── RunChoiceAndFusionOverlays.tsx # Level-up draft & Fusion Lab modals
│   │   ├── SignalBreacherApp.tsx     # Main 16:9 stage & throttled HUD controller
│   │   └── TitleAndSummaryOverlays.tsx # Title screen, Pause overlay & Run Summary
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
