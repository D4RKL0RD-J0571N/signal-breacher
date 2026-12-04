# Signal Breacher — itch.io Storefront & Upload Guide

## Recommended itch.io Project Settings
- **Title:** Signal Breacher
- **Kind of project:** HTML5
- **Upload file:** `release/Signal-Breacher-v1.1.0-Itchio.zip` (generated via `npm run package:itch`; `index.html` and `./assets/` live directly at zip root)
- **Embed options:**
  - **Viewport dimensions:** `1280 × 720`
  - **Automatically start on page load:** Optional (Title Screen loads cleanly in `<1s`)
  - **Fullscreen button:** Enabled
  - **Mobile friendly:** Enabled (Drag-to-Aim + `0.28s` Hold-to-Overclock & compact mobile HUD)
  - **SharedArrayBuffer support:** Not required
- **Media Assets:**
  - **Cover Image (`630×500`):** `docs/itch/cover-630x500.png`
  - **Header Banner (`960×240`):** `docs/itch/banner-960x240.png`

---

## Copy-Paste Description

### Defend Relay Station AEGIS-9
You are the orbital defense commander aboard **Relay Station AEGIS-9**, guarding the frontier quantum beacon and black-box telemetry vaults against the encroaching **Nullifier Armada**.

Sweep your targeting uplink across the `1280 × 720` orbital perimeter to pulse down **Galaga-style void squadrons**, shoot down incoming **Void Plasma Bolts** mid-flight, vacuum dropped **Data Shards**, and forge irreversible **Weapon Fusions** before facing the 3-phase **Nullifier Sovereign**.

### Features
- **Galaga & Spacewar Swarm Choreography:** Squadrons swoop in on curved flight paths, hold outer orbital formations, telegraph dive lanes, and launch interceptable Void Plasma Bolts.
- **Tactical Story Beats & Operator Comms:** Skippable radio transmissions between Sectors 1–6, reactive Level-Up comms, and 4 asymmetric Operators (`VEX`, `KARA`, `ZERO`, `BASTION`).
- **Modular 4-Active / 2-Passive Arsenal & Fusions:** Combine 8 base systems, 4 elemental payloads (`Shock`, `Freeze`, `Fire`, `Corruption`), 6 behavior modifiers, and 5 Curated Evolutions + Generic Hybrids.
- **Dual Art Pipeline (`SPR` ↔ `SDF`), 4-Tab Studio & 4 Languages (`EN/ES/FR/DE`):** Toggle live between the **37-slot NanoBanana Sprite Pack** and zero-sprite **WebGL2 Instanced GLSL SDF Shaders** with tunable **Shader Presets**, place custom **Orbital Decorations**, listen to the **10-track Music Flow OST + 20 sliced SFX/stingers** (plus 3 procedural synth styles), or export/import unified **Mod Pack v2** JSON bundles.
- **20-Node Radial Research Lattice & Stage 3 Extraction:** Risk pushing deeper for Sector 6 Victory or trigger an emergency Extraction after defeating the Aegis Warden.

### Controls
- **Mouse / Touch Drag:** Aim Scanner Pulse, Escort Darts & Magnetic Shard Vacuum
- **Left-Click / `Space` / Keep Pressing Touch Stage (`HOLD OC` Pad):** Charge & fire continuous **Overclock Pulses** (`0.28s` hold charges & boosts shard pull `+28%`, intercepting Void Plasma Bolts)
- **`1` / `2` / `3`:** Quick-pick Level-Up upgrade cards (`F` opens Fusion Lab)
- **`P` / `Esc` / Android Back:** Pause Run (or Skip Story Transmission)
- **`M`:** Mute / Unmute Audio
