# Signal Breacher — System Architecture (`v2.6.0+`)

> Deep technical reference covering deterministic simulation across the `3200 × 1800` Deep Void world, Galaga / Astro-Avenger armada choreography, free camera panning, desktop SSAA supersampling, the dual WebGL2 SDF + sharp mip-pyramid sprite pipeline, the 15-plate Hard-Sci-Fi Orbital Command Titanium UI Chrome & custom hardware controls, procedural/OST audio, and FNV-1a checksummed persistence.

---

## 1. Design Philosophy & Layer Boundaries

**Signal Breacher** enforces strict separation of concerns across pure deterministic domain/simulation modules, GPU/Canvas2D rendering, audio synthesis/streaming, and the React 19 UI shell:

```text
Utils (`src/utils/`)             --> Pure math/angle lerp, colors, LCG PRNG, safe storage helpers
Domain (`src/domain/`)           --> Zero-DOM rules: 20-node Lattice, 28-node Skill Tree, Armada shapes, Story & Weapons
Effects (`src/effects/`)         --> 0-GC EffectsManager (256 particles, 64 shockwaves, 96 arcs, trauma, hitstop)
Engine (`src/engine/`)           --> Fixed-step sim, CameraController, ArmadaGroupSlot AI, Boss & 240-slot Shard pool
Shaders (`src/shaders/`)         --> GLSL ES 3.00 shaders & 4 tunable presets (Obsidian, Neon, CRT, Void)
Themes (`src/themes/`)           --> CV-calibrated 4-theme registry (--sb-* tokens, GL uniforms, 2D palette)
Decorations (`src/decorations/`) --> Deep Void orbital props with SPR/SDF fallback & frustum culling
Assets (`src/assets/`)           --> 37-slot registry, progressive sharp-mip SpriteAtlasLoader, LayeredWeaponComposer
Input (`src/input/`)             --> TouchControlController (drag-to-aim, pinch-zoom & 0.28s Hold-to-Overclock)
Renderer (`src/renderer/`)       --> WebGL2 instanced SDF (MSAA + 1.5×–2.5× SSAA) + StaticBackdropCache + 2D overlay
Audio (`src/audio/`)             --> Music Flow 10-track OST streamer, AudioAssetBank SFX/stingers & synth fallback
I18n (`src/i18n/`)               --> Type-safe EN/ES/FR/DE UI, Customizer, Story Beat & 28-Node Skill Tree copy
Persistence (`src/persistence/`) --> Settings (SSAA resolveTargetRenderDpr), RunCustomizationConfig, Cloud Save v2
Editor (`src/editor/`)           --> 4-tab In-Game Studio (Assets, Decor, Shaders, Sandbox) + ModPack v2
UI (`src/ui/`)                   --> Orbital Command HUD, TacticalControls (15 Titanium UI Plates), Radar & Modals
```

---

## 2. Deep Void Space, Free Camera & Deterministic Simulation

### Deep Void World & Free Camera (`src/engine/cameraController.ts`, `src/renderer/rendererTypes.ts`)
- **World vs. Viewport Coordinates**: Logical viewport is aspect-locked `1280 × 720` (`16:9`) projecting into a **`3200 × 1800` Deep Void** sector with **Relay Station AEGIS-9** centered at `(1600, 900)`.
- **Full-Sector Zoom (`0.40x – 2.0x`)**: At `0.40x` (`1280 / 0.40 = 3200`), the entire battlefield fits inside one tactical view; at `2.0x`, high-res sprites fill the frame in close-up detail.
- **Multi-Modal Free Panning**: Persistent `anchorX/anchorY` smoothly clamped inside frustum bounds supports **WASD / Arrow keys**, **Right/Middle-Click drag** (`panCameraByScreenDelta`), toggleable **desktop edge-scroll**, clickable/draggable **Sector Radar Minimap** (`setCameraAnchor`), subtle look-ahead, and **`C` / `Home` Core recenter** (`recenterCameraOnCore`).
- **Screen-Space Off-Screen Indicators (`canvasOverlayRenderer.ts`)**: Projects crisp aerospace edge chevrons pointing to **AEGIS-9 Base** when panned away, **Boss**, **Elites**, pulsing **Void Sniper** lock-ons, and capped outer armada ticks.

### Galaga / Astro-Avenger Armada AI & Active Enemy Shooters (`src/domain/swarmPatterns.ts`, `src/engine/swarmSimulation.ts`)
- **Zero-GC `ArmadaGroupSlot` Pool (`MAX_ARMADA_GROUPS = 12`)**: Every wave claims a shared marching formation anchor with deterministic geometry (`crescent`, `v_wedge`, `broadside`, `sniper_screen`, `escort_arc`). Ships enter along cubic Bezier swoops and dock into synchronized rows that breathe and march around AEGIS-9 for `14–18s`.
- **Fleet Attack Director**: Caps simultaneous dive strikers (`2` in Sector 1, up to `4` in late sectors), peeling off 1–2 front-rank Raiders with a `0.85s` dive telegraph for curving swoop-and-strafe bombing passes (firing mid-dive and looping back via `return_to_formation` on pass 1).
- **Sector 1+ Active Shooters & Fair Void Snipers**: Raiders (`square`) fire staggered plasma volleys from Sector 1 onward; Armored Bastions (`hex`) fire twin spread salvos while marching; Elites fire 2- and 3-bolt fanned salvos. **Void Snipers** (`corruptor` with `isSniper`) orbit inside sinusoidally bounded lanes (`560–710px`, clamped away from unreachable map corners) with a `1.4s` crimson laser sightline that is interruptible by Shock.

### Shard-Controlled XP, 28-Node Skill Tree & Modular Combat (`src/domain/skillTreeRegistry.ts`, `src/domain/rogueliteContent.ts`)
- **Shard-Controlled Leveling**: Defeating enemies drops XP-bearing **Data Shards** (`ShardPoolAndAudioThrottle`, 240 zero-GC slots). Players control level-up timing by sweeping shards in with their magnetic vacuum. Each level grants both a 3-card Arsenal draft AND **+1 Skill Point** for the **28-Node Mid-Run Tactical Skill Tree** (`Citadel`, `Arsenal`, `Reactor`, `Recon` — 4 tiers, 7 nodes/branch, localized in EN/ES/FR/DE).
- **Autonomous Companions & Telemetry Paint**: 4 asymmetric Operators (`VEX`, `KARA`, `ZERO`, `BASTION`) deploy upgradable companions (`Bastion Sentry`, `Volt Relay Pylon`, `Harvester Seeker`, `Orbital Sentry Wing`, up to `24` deployed units) while manual aiming stamps **Telemetry Paint** (`+25%` focus damage, `+35%` Shards, `+25%` XP).
- **Procedural `[Chassis × Delivery × Payload × Mutation]` & Lv 1+ Fusions**: Dynamic weapon blueprints rendered by `LayeredWeaponComposer` combine at **Lv 1+** across curated evolutions and chainable hybrids (up to `99` slots/effects in Free Roam).
- **Pre-Allocated Pools**: `128` enemies, `384` projectiles/mines, `24` turrets, `32` sweep beams, `240` shards, `256` particles, `1024` FX vertices.

---

## 3. Supersampling (SSAA), Sharp Mip-Pyramid & Dual Rendering Pipeline

### Crisp Desktop Supersampling & Sharp Mips (`settingsStore.ts`, `spriteAtlasLoader.ts`, `webgl2SignalRenderer.ts`, `canvasOverlayRenderer.ts`)
- **Desktop SSAA (`resolveTargetRenderDpr`)**: Computes backing resolution from both `devicePixelRatio` and live `stageSize.width / ARENA_WIDTH`:
  - **`Auto` (Desktop GPU):** `1.5×–2.5×` SSAA (`1920×1080` to `3200×1800` backing canvas, eliminating 720p stretch blur on 1080p/1440p monitors).
  - **`Crisp / Ultra SSAA`:** `2.0×–2.5×` SSAA.
  - **`Performance` / Compact Touch / Software GPU:** `0.85×` / `1.0×` for steady 60+ FPS mobile thermal efficiency.
- **WebGL2 Hardware MSAA + Canvas2D High-Quality Filtering**: WebGL2 initializes with `antialias: true` (`effectiveDpr` up to `2.5`), while `CanvasOverlayRenderer` sets `ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'` every frame.
- **Progressive `2×` Halving Mip Pyramid + Alpha-Safe Unsharp Pass**: `SpriteAtlasLoader` keeps `512px` base resolution for ships/Core/Boss/elites/decorations and `256px` for shards/projectiles/drones, generates `256 → 128 → 64` mips via progressive `2×` halving with a mild interior-only `3×3` unsharp pass (`0.24–0.28`, preserving clean silhouette alpha), and `CanvasOverlayRenderer` dynamically picks the exact mip bucket from `worldSize × cameraZoom × dpr`.

### Dual Art Pipeline (`SPR` ↔ `SDF`)
1. **NanoBanana Sprite Mode (`artMode: 'nanobanana_sprites'`)**: Renders all 37 bundled 2K-sourced Deep Void sprites + procedural deep-space starfield/nebula backdrop (`StaticBackdropCache`) while WebGL2 skips redundant Pass-2 SDF geometry for active sprite slots.
2. **Procedural Vector SDF Mode (`artMode: 'procedural_sdf'`)**: `<= 3` GPU draw calls using custom `GLSL ES 3.00` instanced SDF shaders, with seamless automatic Canvas 2D fallback when WebGL2 is unavailable.

---

## 4. Hard-Sci-Fi Orbital Command UI & 15-Plate Titanium Chrome (`src/ui/`, `public/assets/ui/`)

- **Design System (`.impeccable.md`, `src/index.css`)**: `Oxanium` display, `Chakra Petch` UI body, and `JetBrains Mono` tabular telemetry over 45° chamfered dark titanium panels (`.sb-plate`, `.sb-chamfer*` inside `@layer components`) and uniform-stroke SVG icons (`src/ui/TacticalIcons.tsx`).
- **Custom Hardware Control Primitives (`src/ui/TacticalControls.tsx`)**: All menus, Settings, Free Roam Customizer, 4-Tab In-Game Studio, Pause, Summary, Comms, and Level-Up Holocards replace generic browser `<input type="range">`, `<select>`, `<input type="checkbox">`, and flat modals with relative-path (`./assets/ui/...`) titanium components safe across Vite dev, `itch.io` subpath builds, and Capacitor Android WebView:
  - `TacticalModalFrame` (`ui_modal_frame.png`, `1024×590` 9-sliced corner armor + cyan L-brackets).
  - `TacticalHoloCard` (`ui_holocard_frame.png`, `571×768` 9-sliced amber/cyan bezel for Level-Up Draft cards).
  - `TacticalSlider` (`ui_slider_track.png` `768×160` + `ui_slider_thumb.png` `128×128` synchronized over accessible `<input type="range">` across Settings, Customizer, Shaders, Decor & Audio).
  - `TacticalToggle` (`ui_toggle_frame.png`, `384×184` steel housing + illuminated stadium actuator).
  - `TacticalSelect` (`ui_dropdown_frame.png`, `768×291` 9-sliced chevron bezel + fullscreen/viewport-aware portal listbox).
  - `TacticalActionButton` (`ui_btn_primary.png` `640×242` anodized bronze CTA & `ui_btn_tactical.png` `640×243` gunmetal secondary chrome).
- **Live HUD, Comms & Touch Plates (`public/assets/ui/*.png`)**:
  - `ui_hud_plate.png` (`1024×378`) — Top-center **AEGIS-9 Core Hull Integrity & Sector Clock Bridge**.
  - `ui_sector_badge.png` (`640×308`) — Top-left winged **Sector / Level / Companion / XP** readout with recessed XP bar slot.
  - `ui_radar_bezel.png` (`768×441`, alpha-cut hollow center preserving cyan calibration ticks) — Frames the live 20 Hz **Sector Radar Minimap** (`TacticalRadarMinimap.tsx`).
  - `ui_weapon_socket.png` (`640×228`) — Houses transparent-keyed weapon sprites (`atk_*`, `evo_*`, procedural recipes) in the bottom-left Modular Arsenal Dock.
  - `ui_boss_bar_frame.png` (`1024×225`) — Frames the winged **Sovereign Boss Integrity Crown**.
  - `ui_comms_panel.png` (`1024×390`, dual hollow viewports) — Frames `StoryBeatOverlay` transmissions (`relay_ai_portrait.png` & remastered `VEX` / `KARA` / `ZERO` busts).
  - `ui_touch_oc_pad.png` (`256×256`) — Circular brushed titanium reactor dial around the Android `HOLD OC` SVG gauge.
- **Wired SVG PCB Circuit Skill Tree (`TacticalSkillTreeModal.tsx`)**: Renders orthogonal energized/unlocked/locked circuit traces connecting all 4 tiers across a dedicated `T1–T4` gutter.
- **Collapsible Command Utilities Drawer**: Consolidates `Studio`, `Art Pipeline (SPRITES/VECTOR)`, `Supersampling (AUTO 1.5×+ / ULTRA 2×+ / PERF)`, `Edge-Scroll Pan`, `Viewport`, and `Fullscreen` out of the main HUD bar.

---

## 5. Audio, In-Game Studio, Persistence & Android Capacitor Runtime

- **Audio (`src/audio/`)**: `MusicEngine` streams the **10-track Music Flow OST** (`public/assets/audio/ost/*.mp3`) dynamically by gameplay mood or manual Jukebox selection, paired with 20 low-latency decoded SFX/stinger buffers (`AudioAssetBank`) and 3 procedural Web Audio synth fallbacks (`35ms` chromatic pickup / `45ms` scanner throttling).
- **4-Tab In-Game Studio (`src/editor/`)**: Hot-swap all 37 sprite slots, place/rotate Deep Void props, tune 4 GLSL shader presets, audition OST/SFX, and export/import **Mod Pack v2** JSON bundles.
- **Persistence & Cloud Save v2 (`src/persistence/`)**: Automatic `v1 -> v2` migration with `100%` `round(baseCost * 1.45^L)` shard refund, **FNV-1a checksummed** JSON Cloud Save envelopes, and 8 roguelite achievements.
- **Capacitor Android Wrapper (`android/`, `src/input/`)**: `sensorLandscape` orientation lock, edge-to-edge sticky immersive UI (`MainActivity.java`), drag-to-aim + two-finger pinch zoom + `0.28s` Hold-to-Overclock `TouchHudControls`, adaptive icons from `title_emblem.png`, and hardware Back routing.
