<div align="center">

<img src="docs/images/sb-banner.png" alt="Signal Breacher Banner" width="100%" />

# SIGNAL BREACHER

**Cyber-Arcade Roguelite · Hybrid WebGL2 SDF & 37-Sprite Pipeline · Capacitor Android · 4-Language UI**

[![CI](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/ci.yml?branch=main&style=for-the-badge&logo=githubactions&label=CI)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/release.yml?style=for-the-badge&logo=github&label=Release)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/release.yml)
[![React 19](https://img.shields.io/badge/React-19-22D3EE?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Android](https://img.shields.io/badge/Android-Capacitor_APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](#android-build--sideload)
[![Tests](https://img.shields.io/badge/Tests-32%2F32_Pass-10B981?style=for-the-badge&logo=node.js&logoColor=white)](#verification--quality)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**Signal Breacher** is a standalone 2D cyber-arcade bullet-hell roguelite for **Web (Desktop & Mobile)** and **Android** targeting **60+ FPS mobile** and **144 FPS desktop**. Command **Relay Station AEGIS-9** across Standard Sector 1–6 campaigns or **Endless Free Roam (Sectors 07+)** against swarming formations, interceptable **Void Plasma Bolts**, and the 3-phase **Nullifier Sovereign**. Every Operator fields an upgradable **Autonomous Citadel System** alongside manual **Drag-to-Aim Telemetry Paint** (`+35%` Shards / `+25%` XP / Turret Focus Priority), procedural **[Chassis × Delivery × Payload × Mutation]** weapon blueprints, and **Lv 1+ Multi-Effect Fusions**.

It pairs cached **Layered Weapon Icons** (`LayeredWeaponComposer`) and a hot-swappable **NanoBanana Sprite Pack** (managed inside a live 4-tab **In-Game Studio**) with a **3-draw-call WebGL2 Instanced GLSL ES 3.00 SDF Renderer** (capped mobile DPR + `StaticBackdropCache` + mip-bucket chroma-keying), **Canvas 2D fallback**, **10-track Music Flow OST + synthesized Web Audio SFX**, **4 languages (`EN/ES/FR/DE`)**, and **FNV-1a checksummed Cloud Save v2**.

---

## Core Capabilities

| Subsystem | Highlights |
| :--- | :--- |
| **Auto-Systems & Drag Synergy** | Unique upgradable Operator companions (`Bastion Turret`, `Volt Pylon`, `Harvester Seeker`, `Orbital Sentry`) defend hands-free until Level-Up; active manual aiming stamps **Telemetry Paint** (`+35%` Shards, `+25%` XP, priority lock). |
| **Procedural Arsenal & Lv 1+ Fusions** | Data-driven **[Chassis × Delivery × Payload × Mutation]** blueprints (`Turret Volley`, `Beam Sweep`, `Orbital Saw`, `Mortar Strike`, `Void Leech` heal), **Lv 1+ Fusions**, additive multi-effect stacking, and chainable hybrids. |
| **Free Roam Endless Mode** | Mode switcher & **Customizations Tab** (`2..99` active slots, `3..99` effects/weapon, up to `24` turrets, spawn/XP multipliers, Lv 1/2 fusion gate, re-fusion toggle, custom seeds, endless Sectors `07+`). |
| **60+ FPS Android & Dual Renderer** | `StaticBackdropCache`, mip-bucket sprite keyer (`64/128/256px`), user-selectable `Render Resolution` (`Auto` / `Perf` / `Crisp`), 0-GC telemetry, drag-to-aim & `0.28s` Hold-to-Overclock pad. |
| **Operators, Lattice & Studio** | **4 asymmetric Operators** (`VEX`, `KARA`, `ZERO`, `BASTION`), **20-node Research Lattice**, **Discovery Codex**, live 4-tab Studio (`Mod Pack v2`), and [Google Flow Asset Prompts](docs/assets/GOOGLE_FLOW_PROMPTS.md). |
| **Zero-GC Engine & Audio** | Seeded LCG PRNG, **128-node / 384-proj / 1024-FX / 240-shard** pools, 10-track OST + 3 synth styles, and `32/32` deterministic `node:test` specs. |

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
| `npm test` | Execute all `32/32` deterministic `node:test` specs (`tsx --test`). |
| `npm run build` | Typecheck and build production bundle into `dist/`. |
| `npm run android:sync` | Build `dist/` and sync web assets/plugins to `android/`. |
| `npm run package:all` | Package `Web.zip`, `Portable.zip`, `Itchio.zip`, compiled `Android*.apk`, and `SHA256SUMS.txt`. |

<details>
<summary><strong>Test Suites (32/32)</strong></summary>

- [`src/domain/breachDomain.test.ts`](src/domain/breachDomain.test.ts) — 20-node DAG integrity, `1.45^L` cost scaling, procedural `[Chassis × Delivery × Payload × Mutation]` rolls & Lv 1/Lv 2+/chain fusion rules
- [`src/domain/storyAndSwarm.test.ts`](src/domain/storyAndSwarm.test.ts) — Sector 1–6 Story Beats, *Galaga* wave transitions, Void Bolt interception
- [`src/engine/signalBreacherEngine.test.ts`](src/engine/signalBreacherEngine.test.ts) — 240-slot 0-GC pool reuse, seeded determinism, Autonomous Companions, Telemetry Paint, Free Roam endless config, boss & pool bounds
- [`src/persistence/persistence.test.ts`](src/persistence/persistence.test.ts) — Strict `16:9` framing, `RenderQualityMode` DPR resolver, `RunCustomizationConfig`, `v1 -> v2` shard refund, FNV-1a Cloud Save, 8 achievements
- [`src/assets/assetPackRegistry.test.ts`](src/assets/assetPackRegistry.test.ts) — Complete 37-slot coverage, JSON manifest round-trip & cached `LayeredWeaponComposer` recipes
- [`src/utils/foundationAndEditor.test.ts`](src/utils/foundationAndEditor.test.ts) — Math/PRNG, EN/ES/FR/DE parity, `EffectsManager`, Shaders, ModPack v2, Escort AI, CV Themes, OST & `TouchControlController`

</details>

---

## Releases & Integrity Verification

Tagged releases (`v*`) build and publish **Web bundles** and the **Android APK** together via [`.github/workflows/release.yml`](.github/workflows/release.yml) on [GitHub Releases](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases).

- **Android Signing:** Add repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` to output a release-signed `-Android.apk`; without secrets, CI publishes an installable `-Android-debug.apk`.
- **Verify Checksums:**

```bash
sha256sum -c SHA256SUMS.txt                                         # macOS / Linux
Get-FileHash .\Signal-Breacher-v2.0.0-Android-debug.apk -Algorithm SHA256  # Windows PowerShell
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
