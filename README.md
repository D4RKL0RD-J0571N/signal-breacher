<div align="center">

<img src="docs/images/sb-banner.png" alt="Signal Breacher Banner" width="100%" />

# SIGNAL BREACHER

**Deep Void Cyber-Arcade Roguelite · Galaga/Astro-Avenger Armada AI · Hard-Sci-Fi Orbital Command UI · SSAA WebGL2 & Capacitor Android**

[![Version](https://img.shields.io/badge/Version-v2.6.0-F59E0B?style=for-the-badge)](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases/tag/v2.6.0)
[![CI](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/ci.yml?branch=main&style=for-the-badge&logo=githubactions&label=CI)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/D4RKL0RD-J0571N/signal-breacher/release.yml?style=for-the-badge&logo=github&label=Release)](https://github.com/D4RKL0RD-J0571N/signal-breacher/actions/workflows/release.yml)
[![React 19](https://img.shields.io/badge/React-19-38BDF8?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript 5.7](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Android](https://img.shields.io/badge/Android-Capacitor_APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](#android-build--sideload)
[![Tests](https://img.shields.io/badge/Tests-38%2F38_Pass-10B981?style=for-the-badge&logo=node.js&logoColor=white)](#scripts--verification)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

[Playable Releases (v2.6.0)](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases/tag/v2.6.0) · [System Architecture](docs/ARCHITECTURE.md) · [Interactive Showcase Presentation](docs/presentation/index.html) · [Showcase PDF Deck](docs/Signal-Breacher-v2.6-Showcase.pdf) · [itch.io Storefront Guide](docs/itch/ITCH_IO_PAGE.md)

</div>

---

## Overview

**Signal Breacher** is a standalone 2D space-defense arcade roguelite for **Web (Desktop & Mobile)** and **Android** targeting **60+ FPS mobile** and **144 FPS desktop**. Command **Relay Station AEGIS-9** at the center of a vast **`3200 × 1800` Deep Void** sector across Standard Campaigns (Sectors 01–06) or **Endless Free Roam (Sectors 07+)** against coordinated *Galaga* / *Astro-Avenger* enemy armadas, active Sector 1+ plasma volleys, orbital **Void Snipers**, and the 3-phase **Nullifier Sovereign**.

In **v2.6.0+**, Signal Breacher pairs a **15-Plate Hard-Sci-Fi Orbital Command UI Chrome Kit** (custom brushed-titanium Google Flow bezels across the Core Bridge, Winged Sector Badge, interactive **Sector Radar**, Holocard Drafts, Dual-Window Comms Bay, and bespoke Hardware Sliders, Toggles & Dropdowns) with **free full-sector camera panning & `0.40x–2.0x` zoom**, **Shard-controlled XP leveling**, **desktop SSAA Supersampling (`1.5×–2.5×`)** + progressive sharp mip-pyramids, **52 bundled Google Flow art & chrome assets**, **10-track Music Flow OST + 20 sliced SFX**, **4 languages (`EN/ES/FR/DE`)**, and **FNV-1a checksummed Cloud Save v2**.

---

## Core Capabilities (`v2.6.0`)

| Subsystem | Highlights |
| :--- | :--- |
| **Free Deep Void Camera & Sector Radar** | Scroll freely across the full **`3200 × 1800`** battlefield via **WASD / Arrows**, **Right/Middle-Click Drag**, toggleable **Edge-Scroll Pan**, or clicking/dragging the live **Sector Radar Minimap** (`0.40x–2.0x` zoom, `C`/`Home` Core recenter, off-screen **AEGIS-9 Home Beacon** & **Void Sniper** lock-on chevrons). |
| **Galaga / Astro-Avenger Armada AI** | Zero-GC **`ArmadaGroupSlot`** choreography (`Crescent`, `V-Wedge`, `Broadside Phalanx`, `Sniper Overwatch Screen`) holds synchronized marching ranks firing rhythmic plasma volleys from Sector 01 onward, while a **Fleet Attack Director** peels off 1–2 strikers for curving swoop-and-return runs; **Void Snipers** patrol fair bounded lanes (`560–710px`). |
| **Shard-Controlled XP & 28-Node Skill Tree** | Enemies drop **XP-bearing Data Shards** so players pace their own level-ups. Each level awards **+1 Skill Point** for the data-driven **28-Node Tactical Skill Tree** (`Citadel`, `Arsenal`, `Reactor`, `Recon`) rendered as a wired SVG PCB circuit graph, alongside the permanent **20-Node Radial Research Lattice**. |
| **Auto-Systems, Blueprints & Lv 1+ Fusions** | 4 asymmetric Operators (`VEX`, `KARA`, `ZERO`, `BASTION`) deploy upgradable **Autonomous Citadel Companions** alongside manual **Telemetry Paint** (`+35%` Shards / `+25%` XP / Turret Focus), procedural **`[Chassis × Delivery × Payload × Mutation]`** rolls, and **Lv 1+ Multi-Effect Fusions**. |
| **Hard-Sci-Fi Orbital Command UI & 15-Plate Flow Chrome** | `Oxanium` / `Chakra Petch` / `JetBrains Mono` typography, bespoke SVG icons, custom [`TacticalControls`](src/ui/TacticalControls.tsx) (`TacticalSlider`, `TacticalToggle`, `TacticalSelect`, `TacticalModalFrame`, `TacticalHoloCard`, `TacticalActionButton`), and **15 alpha-keyed Google Flow titanium chrome plates** across HUD, Comms, Holocards, Settings, Studio, and Android Dial. |
| **SSAA Supersampling & Dual Pipeline** | Desktop **SSAA (`1.5×–2.5×`)** + WebGL2 MSAA + progressive `2×` halving mip-chain with alpha-safe unsharp crispness + dynamic `size × zoom × dpr` mip selection; instant live hot-swap between **37 NanoBanana / Remastered Flow Sprites** (including transparent Batch A weapon/evo icons & Batch B operator/AI busts) and **3-draw-call WebGL2 Instanced SDF Shaders**. |
| **Free Roam Sandbox, Studio & Audio** | Endless Free Roam Customizer (`2..99` active bays, `3..99` effects/weapon, up to `24` turrets, custom seeds), 4-tab **In-Game Studio** (`Mod Pack v2`), **10-track Music Flow OST + 20 SFX/stingers** + 3 procedural synth styles, and **`38/38`** deterministic `node:test` specs. |

---

## Interface & Gameplay Showcase (`v2.6.0+`)

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screen-title.png" alt="Orbital Command Title Bridge" width="100%" />
      <br />
      <sub><strong>Orbital Command Title Bridge</strong> — Remastered Google Flow Operator portraits (<code>VEX</code>, <code>KARA</code>, <code>ZERO</code>), anodized CTA plates &amp; Free Roam toggle.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screen-combat.png" alt="Deep Void Armada Combat & Titanium HUD" width="100%" />
      <br />
      <sub><strong>Deep Void Armada Combat</strong> — Winged Sector Badge XP slot, Core Bridge, Sector Radar bezel, Weapon Hardpoints &amp; active plasma beams.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screen-level-cards.png" alt="Upgrade Draft Titanium Holocards" width="100%" />
      <br />
      <sub><strong>Level-Up Holocard Draft</strong> — 9-sliced <code>ui_holocard_frame</code> vessels housing transparent weapon sprites inside <code>TacticalModalFrame</code>.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screen-comms.png" alt="AEGIS-9 Dual-Window Comms Transmission Deck" width="100%" />
      <br />
      <sub><strong>Dual-Window Comms Console</strong> — <code>ui_comms_panel</code> framing the holographic AEGIS-9 AI core portrait beside Sector transmission copy.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/images/screen-settings.png" alt="Settings Hardware Controls" width="100%" />
      <br />
      <sub><strong>Settings &amp; Calibration Suite</strong> — Bespoke <code>TacticalSlider</code> tracks &amp; hex faders, <code>TacticalToggle</code> switches, and <code>TacticalSelect</code> dropdowns.</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/images/screen-sector-pan.png" alt="Free Camera Panning & Command Utilities Drawer" width="100%" />
      <br />
      <sub><strong>Free Camera Panning &amp; SSAA Drawer</strong> — WASD/RMB/Radar scrolling past AEGIS-9 with cyan Home Beacon &amp; live SSAA switch.</sub>
    </td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%" align="center">
      <img src="docs/images/screen-skill-tree.png" alt="28-Node Wired Tactical Skill Tree" width="100%" />
      <br />
      <sub><strong>28-Node Skill Tree</strong> — Wired SVG PCB graph across Citadel, Arsenal, Reactor &amp; Recon.</sub>
    </td>
    <td width="25%" align="center">
      <img src="docs/images/screen-android-touch.png" alt="Android Landscape Hold-to-Overclock HUD" width="100%" />
      <br />
      <sub><strong>Android Touch HUD</strong> — Circular titanium <code>ui_touch_oc_pad</code> reactor dial &amp; pinch-zoom.</sub>
    </td>
    <td width="25%" align="center">
      <img src="docs/images/screen-assets-replacer.png" alt="4-Tab In-Game Studio Editor" width="100%" />
      <br />
      <sub><strong>In-Game Studio</strong> — 37 sprite overrides, orbital props, GLSL shader sliders &amp; OST sandbox.</sub>
    </td>
    <td width="25%" align="center">
      <img src="docs/images/screen-research-codex.png" alt="20-Node Radial Research Lattice" width="100%" />
      <br />
      <sub><strong>Research Lattice</strong> — 20-node permanent DAG unlocks &amp; evolution recipes.</sub>
    </td>
  </tr>
</table>

<details>
<summary><strong>Operator Roster Concept Art (Google Flow 2K)</strong></summary>
<p align="center">
  <img src="docs/images/operator-roster-concept.jpg" alt="Signal Breacher Operator Roster Concept Art" width="100%" />
</p>
</details>

---

## Controls

| Platform | Aim & Vacuum | Camera Pan & Zoom | Overclock Pulse | Menus & Upgrades |
| :--- | :--- | :--- | :--- | :--- |
| **Desktop** | Move Mouse | `WASD` / Arrows · **Right/Middle-Click Drag** · **Edge-Scroll** · **Click/Drag Radar** · Wheel (`0.40x–2.0x`) · `C` / `Home` Core snap | Left-Click or `Space` (hold for continuous pulse + `+28%` shard magnet) | `1`–`3` pick card · `K` Skill Tree · `F` Fusion · `P`/`Esc` Pause · `M` Mute |
| **Android / Touch** | Drag anywhere on stage | Two-finger **Pinch Zoom** (`0.40x–2.0x`) · Tap/drag **Sector Radar** | Hold stage or bottom-right **`HOLD OC`** pad (`0.28s` charge, auto-pulse) | Tap cards, Skill Tree & Fusion Lab; system Back pauses/closes |

---

## System Architecture

> Full deep-dive technical specification: [**docs/ARCHITECTURE.md**](docs/ARCHITECTURE.md)

```mermaid
flowchart LR
    Engine["SignalBreacherEngine<br/>(3200×1800 Deep Void · 0-GC Armada Pools)"] -->|SoA Frame| GL["WebGL2 Instanced SDF<br/>(MSAA + 1.5×–2.5× SSAA)"]
    Engine -->|SoA Frame| C2D["Canvas 2D Overlay<br/>(Sharp Mip Pyramid + Off-Screen Chevrons)"]
    Cam["CameraController + TouchCtrl<br/>(WASD / RMB Drag / Radar / Pinch)"] --> Engine
    Engine -->|~10 Hz Snapshot + Live Radar| HUD["React 19 Orbital Command HUD<br/>(Google Flow Titanium Chrome)"]
    Studio["In-Game Studio<br/>(37 Sprites, Decor, Shaders)"] -->|Live Overrides| C2D
    Engine -->|35ms Gate| Audio["Music Flow 10-Track OST + Web Audio Synth"]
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
npm run package:android                  # Outputs release/Signal-Breacher-v<ver>-Android-debug.apk
```

---

## Scripts & Verification

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port `5173`. |
| `npm run lint` | Run strict TypeScript typecheck (`tsc --noEmit`). |
| `npm test` | Execute all **`38/38`** deterministic `node:test` specs (`tsx --test`). |
| `npm run build` | Typecheck and build production bundle into `dist/`. |
| `npm run android:sync` | Build `dist/` and sync web assets/plugins to `android/`. |
| `npm run package:all` | Package `Web.zip`, `Portable.zip`, `Itchio.zip`, compiled `Android*.apk`, and `SHA256SUMS.txt`. |

<details>
<summary><strong>Test Suites (38/38 Passing)</strong></summary>

- [`src/domain/breachDomain.test.ts`](src/domain/breachDomain.test.ts) — 20-node Research Lattice DAG, `1.45^L` cost scaling, procedural `[Chassis × Delivery × Payload × Mutation]` rolls & Lv 1/Lv 2+/chain fusion rules
- [`src/domain/storyAndSwarm.test.ts`](src/domain/storyAndSwarm.test.ts) — Sector 1–6 Story Beats, Galaga/Astro-Avenger armada formation holding, Sector 1 active enemy plasma volleys, bounded Void Sniper orbital lanes, and Overclock bolt interception
- [`src/engine/signalBreacherEngine.test.ts`](src/engine/signalBreacherEngine.test.ts) — 240-slot 0-GC shard pool, Shard-controlled XP & +1 SP leveling, seeded determinism, Autonomous Companions, Telemetry Paint, Free Roam endless config, boss & pool bounds
- [`src/persistence/persistence.test.ts`](src/persistence/persistence.test.ts) — Strict `16:9` framing, desktop SSAA & mobile `resolveTargetRenderDpr`, `RunCustomizationConfig`, `v1 -> v2` shard refund, FNV-1a Cloud Save v2, 8 achievements
- [`src/assets/assetPackRegistry.test.ts`](src/assets/assetPackRegistry.test.ts) — Complete 37-slot coverage, JSON manifest round-trip & cached `LayeredWeaponComposer` recipes
- [`src/utils/foundationAndEditor.test.ts`](src/utils/foundationAndEditor.test.ts) — Free Deep Void camera panning (WASD/Drag/Radar/Recenter/Zoom), 28-node Tactical Skill Tree DAG + 4-language parity, Math/PRNG, `EffectsManager`, Shaders, ModPack v2, Escort AI, CV Themes, OST & `TouchControlController`

</details>

---

## Releases & Integrity Verification

Tagged releases (`v*`) build and publish **Web bundles** and the **Android APK** together via [`.github/workflows/release.yml`](.github/workflows/release.yml) on [GitHub Releases](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases).

- **Latest Release:** [**Signal Breacher v2.6.0**](https://github.com/D4RKL0RD-J0571N/signal-breacher/releases/tag/v2.6.0)
- **Android Signing:** Configure repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` to output a release-signed `-Android.apk`; otherwise CI publishes an installable `-Android-debug.apk`.
- **Verify Checksums:**

```bash
sha256sum -c SHA256SUMS.txt                                           # macOS / Linux
Get-FileHash .\Signal-Breacher-v2.6.0-Android-debug.apk -Algorithm SHA256  # Windows PowerShell
```

---

<details>
<summary><strong>Repository Structure</strong></summary>

```text
signal-breacher/
├── .github/workflows/
│   ├── ci.yml                              # Typecheck, 38/38 tests & Vite build CI
│   └── release.yml                         # Tag/manual Web + Android APK Release workflow
├── android/                                # Capacitor Android shell (sensorLandscape, immersive UI, adaptive icons)
├── docs/
│   ├── ARCHITECTURE.md                     # Deep architecture & v2.6.0 pipeline specification
│   ├── GOOGLE_FLOW_UI_CHROME_PROMPTS.md    # Google Flow titanium HUD chrome prompt pack
│   ├── Signal-Breacher-v2.6-Showcase.pdf   # Widescreen showcase presentation deck (PDF)
│   ├── presentation/index.html             # Interactive widescreen HTML slide presentation
│   ├── images/                             # Hero banner, concept art & v2.6.0 showcase screenshots
│   └── itch/                               # itch.io storefront metadata, cover & banner
├── public/assets/
│   ├── audio/                              # 10 Music Flow OST tracks, 6 stingers & 14 SFX clips
│   ├── nanobanana/                         # 37 pre-bundled sprites, portraits (Batch A+B remastered), props & icons
│   └── ui/                                 # 15 alpha-keyed Google Flow titanium HUD, modal & control plates (Batch C)
├── scripts/package-release.mjs             # Cross-platform zip/APK packager & SHA-256 generator
├── src/
│   ├── assets/                             # 37 AssetSlotDefs, sharp mip SpriteAtlasLoader, LayeredWeaponComposer
│   ├── audio/                              # MusicEngine (OST + 3 synth styles) & AudioAssetBank
│   ├── decorations/                        # Deep Void space props with SPR/SDF fallback
│   ├── domain/                             # RunPhase, 20-node Lattice, 28-node Skill Tree, armada patterns & story
│   ├── editor/                             # 4-tab In-Game Studio + ModPack v2 codec
│   ├── effects/                            # EffectsManager (256-slot 0-GC particles, shockwaves, trauma)
│   ├── engine/                             # Deterministic sim, CameraController, Armada AI, Boss & Shard pool
│   ├── i18n/                               # Typed EN/ES/FR/DE UI & 28-node Skill Tree localization
│   ├── input/                              # TouchControlController (drag-to-aim, pinch-zoom & Hold-to-Overclock)
│   ├── persistence/                        # Settings (SSAA DPR), KeyBindings, v1->v2 migration & Cloud Save v2
│   ├── renderer/                           # WebGL2 instanced SDF (MSAA/SSAA) & Canvas 2D overlay/fallback
│   ├── shaders/                            # GLSL ES 3.00 shaders & 4 presets
│   ├── themes/                             # CV-calibrated 4-theme registry
│   ├── ui/                                 # Orbital Command HUD, TacticalControls (15 plates), Radar, Skill Tree & modals
│   └── utils/                              # Math, colors, PRNG, storage helpers & unit tests
├── .impeccable.md                          # Hard-Sci-Fi Orbital Command visual design system
├── TODO.md                                 # Backlog & personal future project notes
├── capacitor.config.ts
├── package.json
└── vite.config.ts
```

</details>

---

## License

Released under the [MIT License](LICENSE) © 2026 [D4RKL0RD-J0571N](https://github.com/D4RKL0RD-J0571N).
