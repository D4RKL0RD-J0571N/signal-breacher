<div align="center">

<img src="docs/images/sb-banner.png" alt="Signal Breacher Banner" width="100%" />

# SIGNAL BREACHER

**Cyber-Arcade Roguelite · Hybrid WebGL2 SDF & 37-Sprite Pipeline · Capacitor Android · 4-Language UI**

[![CI](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/ci.yml?branch=main&style=for-the-badge&logo=githubactions&label=CI)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/release.yml?style=for-the-badge&logo=github&label=Release)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/release.yml)
[![React 19](https://img.shields.io/badge/React-19-22D3EE?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Android](https://img.shields.io/badge/Android-Capacitor_APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](#android-build--sideload)
[![Tests](https://img.shields.io/badge/Tests-27%2F27_Pass-10B981?style=for-the-badge&logo=node.js&logoColor=white)](#verification--quality)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**Signal Breacher** is a standalone 2D cyber-arcade roguelite for **Web (Desktop & Mobile)** and **Android** targeting up to **144 FPS**. Command **Relay Station AEGIS-9** across six orbital threat sectors against *Galaga*-style swarm formations, interceptable **Void Plasma Bolts**, and the 3-phase **Nullifier Sovereign**—assembling constrained **4 Active / 2 Passive** builds via weapon drafts and irreversible mid-run **Fusions**.

It pairs a hot-swappable **37-slot NanoBanana Sprite Pack** (managed inside a live 4-tab **In-Game Studio**) with a **3-draw-call WebGL2 Instanced GLSL ES 3.00 SDF Renderer**, **Canvas 2D fallback**, **10-track Music Flow OST + 20 sliced SFX/stingers**, **4 languages (`EN/ES/FR/DE`)**, and **FNV-1a checksummed Cloud Save v2**.

---

## Core Capabilities

| Subsystem | Highlights |
| :--- | :--- |
| **Core Defense & Swarm AI** | `1280 × 720` tactical arena, 6 sector Story Beats, *Galaga* Bezier entry/dive paths, Core-facing Escort Drones, Stage 3 Extraction, and 3-phase Nullifier Sovereign boss. |
| **Modular Arsenal & Fusions** | **8 base weapons**, **6 passive modifiers**, 4 elemental payloads (`Shock`, `Freeze`, `Fire`, `Corruption`), and **5 Curated Evolutions + Generic Hybrids**. |
| **Dual Renderer & 4 Themes** | Instant `SPR ↔ SDF` hot-swap (`37` sprites vs GLSL ES 3.00 SDF shaders), layered orbital props, and 4 CV-calibrated color themes (`Command Carbon`, `Orbital Aerospace`, `Red Alert Reactor`, `Phosphor Terminal`). |
| **Android Touch & Native Shell** | Drag-to-Aim + `0.28s` Hold-to-Overclock continuous charging (`+28%` shard magnet pull), 2-thumb reactor pad, `sensorLandscape` fullscreen, haptics, and uncrowded compact mobile HUD. |
| **Operators, Lattice & Studio** | **4 asymmetric Operators** (`VEX`, `KARA`, `ZERO`, `BASTION`), **20-node Research Lattice**, **Discovery Codex**, and live 4-tab Studio (`Mod Pack v2` JSON export/import). |
| **Zero-GC Engine & Audio** | Seeded LCG PRNG, **240-slot Shard** & **256-slot FX** pools, 10-track OST + Credits Jukebox, procedural Web Audio synth fallback, and `27/27` `node:test` specs. |

---

## Interface Preview

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screen-title.png" alt="Title Screen and Operator Select" width="100%" />
      <br />
      <sub><strong>Title Shell</strong> — Crest emblem, 4 asymmetric operators & Overdrive toggle.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screen-combat.png" alt="Desktop Core Defense Combat" width="100%" />
      <br />
      <sub><strong>Core Defense</strong> — Circuit arena backdrop, NanoBanana sprites & symmetric HUD.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%" align="center">
      <img src="docs/images/screen-android-touch.png" alt="Android Landscape Hold-to-Overclock HUD" width="100%" />
      <br />
      <sub><strong>Android Touch HUD</strong> — Uncrowded top telemetry + Hold-to-Overclock pad.</sub>
    </td>
    <td width="33%" align="center">
      <img src="docs/images/screen-assets-replacer.png" alt="Art Asset Replacer Studio" width="100%" />
      <br />
      <sub><strong>Studio Editor</strong> — 37 sprite overrides, orbital props, shaders & OST sandbox.</sub>
    </td>
    <td width="33%" align="center">
      <img src="docs/images/screen-research-codex.png" alt="20-Node Radial Research Lattice" width="100%" />
      <br />
      <sub><strong>Research Lattice</strong> — 20-node DAG unlocks & permanent progression.</sub>
    </td>
  </tr>
</table>

---

## Controls

| Platform | Aim & Vacuum | Overclock Pulse | Upgrades & Menus |
| :--- | :--- | :--- | :--- |
| **Android / Touch** | Drag anywhere on stage | Keep pressing stage or bottom-right **`HOLD OC`** pad (`0.28s` charge, `+28%` magnet, continuous auto-pulse) | Tap cards / Fusion Lab; system Back pauses/closes |
| **Desktop** | Move Mouse | Left-Click or `Space` (hold for continuous pulse) | `1`–`3` pick card · `F` Fusion · `P` / `Esc` Pause · `M` Mute |

---

## System Architecture

> Full deep-dive technical spec: [**docs/ARCHITECTURE.md**](docs/ARCHITECTURE.md)

```mermaid
flowchart LR
    Engine["SignalBreacherEngine<br/>(Deterministic LCG + 0-GC Pools)"] -->|SoA Frame| GL["WebGL2 Instanced SDF<br/>(GLSL ES 3.00)"]
    Engine -->|SoA Frame| C2D["Canvas 2D Overlay<br/>(Sprites + Telemetry)"]
    Touch["TouchControlController<br/>(Drag Aim + 0.28s Hold OC)"] --> Engine
    Engine -->|~16 Hz Snapshot| HUD["React 19 HUD & Capacitor Android"]
    Studio["In-Game Studio<br/>(37 Slots, Decor, Shaders)"] -->|Overrides| C2D
    Engine -->|35ms Gate| Audio["Music Flow OST + Web Audio Synth"]
```

---

## Quick Start & Android Build

### Web Development

```bash
git clone https://github.com/D4RKL0RD-J0571N/signal-breacher.git
cd signal-breacher
npm install
npm run dev          # http://localhost:5173 (?autostart=1 jumps straight into combat)
```

### Android Build & Sideload

Requires **JDK 21** and **Android SDK 36** (`ANDROID_HOME` configured):

```bash
npm run android:sync
cd android && ./gradlew assembleDebug    # Windows: .\gradlew.bat assembleDebug
npm run package:android                # Outputs release/Signal-Breacher-v<ver>-Android-debug.apk
```

---

## Scripts & Verification

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on `5173`. |
| `npm run lint` | Run strict TypeScript typecheck (`tsc --noEmit`). |
| `npm test` | Execute all `27/27` deterministic `node:test` specs (`tsx --test`). |
| `npm run build` | Typecheck and build production bundle into `dist/`. |
| `npm run android:sync` | Build `dist/` and sync web assets/plugins to `android/`. |
| `npm run package:all` | Package `Web.zip`, `Portable.zip`, `Itchio.zip`, compiled `Android*.apk`, and `SHA256SUMS.txt`. |

<details>
<summary><strong>Test Suites (27/27)</strong></summary>

- [`src/domain/breachDomain.test.ts`](src/domain/breachDomain.test.ts) — 20-node DAG integrity, `1.45^L` cost scaling, XP & fusion validation
- [`src/domain/storyAndSwarm.test.ts`](src/domain/storyAndSwarm.test.ts) — Sector 1–6 Story Beats, *Galaga* wave transitions, Void Bolt interception
- [`src/engine/signalBreacherEngine.test.ts`](src/engine/signalBreacherEngine.test.ts) — 240-slot 0-GC pool reuse, seeded LCG determinism, combat & boss outcomes
- [`src/persistence/persistence.test.ts`](src/persistence/persistence.test.ts) — Strict `16:9` framing, `v1 -> v2` shard refund, FNV-1a Cloud Save, 8 achievements, touch settings
- [`src/assets/assetPackRegistry.test.ts`](src/assets/assetPackRegistry.test.ts) — Complete 37-slot coverage & JSON manifest round-trip
- [`src/utils/foundationAndEditor.test.ts`](src/utils/foundationAndEditor.test.ts) — Math/PRNG, EN/ES/FR/DE parity, `EffectsManager`, Shaders, ModPack v2, Escort AI, CV Themes, OST & `TouchControlController`

</details>

---

## Releases & Integrity Verification

Tagged releases (`v*`) build and publish **Web bundles** and the **Android APK** together via [`.github/workflows/release.yml`](.github/workflows/release.yml) on [GitHub Releases](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases).

- **Android Signing:** Add repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` to output a release-signed `-Android.apk`; without secrets, CI publishes an installable `-Android-debug.apk`.
- **Verify Checksums:**

```bash
sha256sum -c SHA256SUMS.txt                                         # macOS / Linux
Get-FileHash .\Signal-Breacher-v1.0.0-Android-debug.apk -Algorithm SHA256  # Windows PowerShell
```

---

<details>
<summary><strong>Repository Structure</strong></summary>

```text
signal-breacher/
├── .github/workflows/
│   ├── ci.yml                  # Typecheck, 27/27 tests & Vite build CI
│   └── release.yml             # Tag/manual Web + Android APK Release workflow
├── android/                    # Capacitor Android shell (sensorLandscape, immersive UI, adaptive icons)
├── docs/
│   ├── ARCHITECTURE.md         # Deep architecture & pipeline specification
│   ├── images/                 # Banner & Web/Android showcase screenshots
│   └── itch/                   # itch.io storefront metadata, cover & banner
├── public/assets/
│   ├── audio/                  # 10 Music Flow OST tracks, 6 stingers & 14 SFX clips
│   └── nanobanana/             # 37 pre-bundled sprites, portraits, props & icons
├── scripts/package-release.mjs # Cross-platform zip/APK packager & SHA-256 generator
├── src/
│   ├── assets/                 # 37 AssetSlotDefs, manifest codec, SpriteAtlasLoader
│   ├── audio/                  # MusicEngine (OST + 3 synth styles) & AudioAssetBank
│   ├── decorations/            # Orbital space prop registry & SPR/SDF renderer
│   ├── domain/                 # RunPhase, 20-node Lattice, content, story & swarm patterns
│   ├── editor/                 # 4-tab In-Game Studio + ModPack v2 codec
│   ├── effects/                # EffectsManager (256-slot 0-GC particles, shockwaves, trauma)
│   ├── engine/                 # Deterministic simulation, boss, swarm & 240-slot shard pool
│   ├── i18n/                   # Typed EN/ES/FR/DE localization dictionaries
│   ├── input/                  # TouchControlController (drag-to-aim & Hold-to-Overclock)
│   ├── persistence/            # Settings, KeyBindings, v1->v2 migration & FNV-1a Cloud Save v2
│   ├── renderer/               # WebGL2 instanced SDF renderer & Canvas 2D overlay/fallback
│   ├── shaders/                # GLSL ES 3.00 shaders & presets
│   ├── themes/                 # CV-calibrated 4-theme registry
│   ├── ui/                     # React 19 HUD, TouchHudControls & responsive modals
│   └── utils/                  # Math, colors, PRNG, storage helpers & tests
├── capacitor.config.ts
├── package.json
└── vite.config.ts
```

</details>

---

## License

Released under the [MIT License](LICENSE) © 2026 [D4RKL0RD-J0571N](https://github.com/D4RKL0RD-J0571N).
