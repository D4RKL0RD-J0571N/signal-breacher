# Signal Breacher v2.5 — Deep Void Sector, Zoom Camera, Shard-XP RPG, Enemy Shooter AI & Accessible Polish Spec

**Date:** 2026-12-07  
**Branch:** `game_polish_and_design`  
**Status:** Hardened & Approved (All Spec Review Defects Resolved)

---

## 1. Goals & Problem Statement

Playtesting of v2.0 surfaced six concrete gameplay and UX issues resolved in this overhaul:
1. **Pure Deep Void Space Setting:** Retire `arena_backdrop.png` heavy flat steel floor plate from default rendering (rendered only if the user explicitly overrides `arena_backdrop` in Studio via `SpriteAtlasLoader.hasCustomOverride('arena_backdrop')`). Commit 100% to **Deep Void Space**—3-layer parallax starfields, subtle orbital range rings centered on **AEGIS-9**, outer nebulas, drifting hull debris, and navigation beacons.
2. **Expanded `3200 × 1800` World & Dynamic Camera Zoom (`0.45x – 2.0x`):** Enlarge entity & sprite presentation (`1.3x` world scale parity across WebGL2 SDF and Canvas2D sprites + `128px` turret mips) and introduce smooth camera zoom via mouse wheel, Android 2-finger pinch-to-zoom, and HUD `- / 1x / +` controls.
3. **Shard-Controlled XP & Dynamic 28-Node Tactical Skill Tree:** Enemies drop **Shards carrying XP + Currency** (`xpValue` stored on each `ShardSlot`). Normal kills do NOT grant instant XP—only **absorbing Shards** advances the XP bar so players tactically control when to Level-Up. Every Level-Up opens the **3-card Weapon Draft** **AND** awards **`+1 Tactical Skill Point (SP)`** spendable mid-run in a new data-driven **28-node Tactical Skill Tree** (`4 branches × 7 nodes` across Tiers `1–4`). The existing 20-node Permanent Research Lattice (`UPGRADE_NODES`) remains intact for v2 Cloud Save compatibility.
4. **Aggressive Ranged Enemy AI & Extended Playtime:** Upgrade `Swarm Raiders`, `Armored Bastions`, and outer-perimeter **Void Snipers** (`1.4s` crimson charge laser sightline + fast piercing Void Lance), and lengthen Sectors `01–06` to **`90–120s`** each.
5. **Animations, Hit Feel & Edge Awareness:** Persistent per-turret recoil kickback + muzzle flash flares, frustum-culled ship thruster cones, sniper aim beams, and screen-space off-screen threat edge indicators whenever any Elite, Boss, or Sniper lies outside the active camera frustum.
6. **Accessible Plain-Language UI, 4-Language Parity (`EN/ES/FR/DE`) & 4-Step Interactive Tutorial:** Concise icon-first UI cards, zero jargon walls, complete `EN/ES/FR/DE` localization for all new & shell UI chrome (`RadialUpgradeTreePanel`, `TacticalSkillTreeModal`, `TutorialOverlay`, Zoom/HUD controls, and all 28 Skill Tree titles/short descriptions), plus a skippable first-run 4-step Tutorial (`?autostart=1` suppresses tutorial unless `?tutorial=1`).

---

## 2. Architecture & Hardened Technical Contracts

### 2.1 Shared `3200 × 1800` World & Camera Controller (`src/renderer/rendererTypes.ts`, `src/engine/cameraController.ts`)
- **Constants (`rendererTypes.ts`):**
  - Keep `ARENA_WIDTH = 1280`, `ARENA_HEIGHT = 720` (logical viewport / canvas size & `16:9` lock).
  - Add **`WORLD_WIDTH = 3200`**, **`WORLD_HEIGHT = 1800`**, **`CORE_X = 1600`**, **`CORE_Y = 900`**, **`CORE_RADIUS = 40`**.
- **World-Space Migration Checklist (Zero Stranded `1280×720` Coords):**
  - `src/engine/shardPool.ts`: Migrate `spawnBurst` & `step` bounds from `ARENA_*` to `WORLD_WIDTH` / `WORLD_HEIGHT`.
  - `src/engine/signalBreacherEngine.ts`: Migrate `setCursor`, `seedAmbientTitleNodes`, `stepAmbientTitleKinematics`, `spawnPerimeterEnemy`, `spawnSquadronMember`, `spawnSpecificNode`, Nova knockback, Mine placement, Friendly projectile bounds/ricochet, Enemy Void Bolt culling, and Corruptor direct-orbit clamp to `WORLD_WIDTH` / `WORLD_HEIGHT`. Set initial `cursorY = CORE_Y - 180` (keeping default cursor clear of Core so `storyAndSwarm.test.ts` Void Bolt impact test stays deterministic). Set `spawnBossNullifier` (`CORE_Y - 290` / `CORE_Y - 240`) and `triggerSandboxEffect('bolts')` (`CORE_Y - 280`) relative to `CORE_Y`.
  - `src/engine/swarmSimulation.ts` & `src/domain/swarmPatterns.ts`: Migrate `configurePatternNode`, `stepSlingshot`, `stepOrbitPatrol` bounds to `WORLD_*`; scale `formRadius` (`320..560`), `entryDurSec` (`2.2..3.4s`), and Bezier tangent offsets (`320..220`) cleanly for `3200×1800` approach lanes.
  - `src/decorations/decorationRegistry.ts`, `DecorationEditorTab.tsx`, `modPackCodec.ts`: Center `createDefaultDecorations()` around `(CORE_X, CORE_Y)` across `3200×1800`, clamp `sanitizeDecorations` to `[40, WORLD_WIDTH - 40]` × `[40, WORLD_HEIGHT - 40]`, bump `DECORATIONS_STORAGE_KEY` to `signal_breacher_decorations_v2` (non-destructively recentering any legacy `v1` props by `+(CORE_X - 640, CORE_Y - 360)`), and convert stage click placement via `screenToWorld`.
- **Feedback-Free Camera (`src/engine/cameraController.ts`):**
  - `CameraState`: `{ x, y, zoom, targetX, targetY, targetZoom, minZoom: 0.45, maxZoom: 2.0 }` (default `zoom = 0.85`, centered at `(CORE_X, CORE_Y)`).
  - **No Positive Feedback Loop:** `stepCamera(cam, normScreenX, normScreenY, dt)` computes gentle look-ahead pan solely from **normalized viewport pointer coordinates** (`normScreenX = (screenX - 640) / 640`, `normScreenY = (screenY - 360) / 360`, max pan offset `±260px` scaled by `clamp((zoom - 0.65) / 1.35, 0, 1)`), clamped cleanly inside `[halfViewW, WORLD_WIDTH - halfViewW]` × `[halfViewH, WORLD_HEIGHT - halfViewH]`.
  - `SignalBreacherApp.tsx` retains `lastScreenPointerRef = { x, y }` and re-projects `screenToWorld(cam, x, y)` inside `tick()` every frame so moving/zooming the camera continuously updates `engine.setCursor(...)` even while the pointer is stationary.
- **Pinch-to-Zoom vs Hold-to-Overclock (`src/input/touchControlController.ts`):**
  - Track up to 2 stage touch pointers in a small pre-allocated structure (`primaryPointerId`, `secondaryPointerId`, `p1X/Y`, `p2X/Y`, `pinchPrevDist`).
  - When Finger #2 lands on stage, **immediately clear `stageHoldActive = false`**, mark `pinching = true`, and emit `cancelOverclockHold = true` so `engine.setOverclockHoldActive(false)` resets `overclockHoldSec = 0` cleanly (zero accidental Overclock discharges or ZERO 3-HP vents during pinch!).
  - Keep `shouldTrackMove(pointerId, 'touch')` returning `false` for non-primary pointers or while `pinching === true` (preserving `foundationAndEditor.test.ts` contract!).
  - Attach a non-passive `wheel` event listener on `stageRef` for smooth desktop mouse-wheel zooming (`±0.12` per notch).

### 2.2 Synchronized Deep Void Shaders, 128px Mips & Zero-GC FX (`src/shaders/`, `src/renderer/`)
- **Unified Screen-Space Shake & Zoom Projection:**
  - All 3 WebGL2 shaders (`BACKDROP_VS/FS`, `INSTANCE_VS/FS`, `FX_VS/FS`) accept `uniform vec3 uCameraView;` (`camX, camY, zoom`).
  - Vertex transform (WebGL2) & Canvas2D transform apply **camera pan/zoom FIRST**, then **screen-space `shakeX/shakeY` AFTER zoom**, ensuring zero drift between WebGL2 SDF/FX and Canvas2D sprites at any zoom level (`0.45x..2.0x`):
    - WebGL2: `screenPos = (worldPos - uCameraView.xy) * uCameraView.z + uArenaSize * 0.5 + uShakeOffset;`
    - Canvas2D: `ctx.translate(ARENA_WIDTH * 0.5 + frame.shakeX, ARENA_HEIGHT * 0.5 + frame.shakeY); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);` (also applied inside `drawFallbackArena`!).
  - Pass `uCameraView.z` to `INSTANCE_FS` and `FX_FS` so SDF anti-aliasing (`aa = 1.25 / max(0.45, uZoom)`) stays razor crisp at `0.45x` overview and `2.0x` closeup.
  - **`BACKDROP_FS` (Pure Deep Void Space):** 3 parallax star layers (`0.25x`, `0.55x`, `1.0x`), faint radial orbital range circles around `(CORE_X, CORE_Y)` at `320px`, `680px`, `1120px`, `1500px`, subtle Core reactor glow, and optional faint sector grid when `highContrastGrid` is toggled.
- **Frustum-Culled Decorations & No Static World Buffer:**
  - Remove world-space `below_grid` decoration baking from `StaticBackdropCache` (which only caches optional screen-space fallback fills or custom overridden `arena_backdrop` if `spriteAtlas.hasCustomOverride('arena_backdrop')` is true). Render all space decorations (`nebula_cloud`, `orbital_debris`, `relay_pylon`, `nav_beacon`) directly in the camera-transformed pass with frustum AABB culling.
- **Scale Parity & Crisp Turret Mips:**
  - Scale gameplay radii uniformly (`CORE_RADIUS = 40`, enemy blueprint radii `+22–28%`, turret draw radius `18px`) so **both** `nanobanana_sprites` AND `procedural_sdf` modes look bold and readable without clipping status rings or Paint lock brackets.
  - Upgrade `LayeredWeaponComposer.getTurretSpriteMip128` (`128×128` cached canvas mip) so zoomed-in `2.0x` closeups of your 8 custom weapon chassis PNGs stay razor sharp!
- **Zero-GC Animations & New SoA Buffers (`rendererTypes.ts`):**
  - `TurretSoAView`: add `recoil: Float32Array(MAX_TURRETS)` and `muzzleFlash: Float32Array(MAX_TURRETS)` backed by persistent engine decay arrays (`turretRecoil`, `turretFlash`) updated inside `step(simDt)`.
  - `SignalNodeSoAView`: add `speed: Float32Array(MAX_NODES)` for frustum-culled animated engine thruster cones (zero `createRadialGradient`, gated by `!options.reducedMotion`).
  - `SniperBeamView`: pre-allocated SoA (`count`, `x1`, `y1`, `x2`, `y2`, `chargeRatio: Float32Array(MAX_NODES)`) on `EngineRenderFrame`, stepped inside `step(simDt)` (also move `stepAndFillBeams` duration advance into `step(simDt)` so pausing freezes beam animations cleanly!).
  - **Off-Screen Threat Chevrons:** Drawn in screen space around viewport margins whenever any active Elite, Boss, or Void Sniper sits outside the active camera frustum bounds.

### 2.3 Shard-Controlled XP Flow (`src/engine/shardPool.ts`, `src/engine/signalBreacherEngine.ts`)
- Extend `ShardSlot` with `xpValue: number`, `ShardStepResult` with `collectedXp?: number`, and `spawnBurst(x, y, totalValue, rng, totalXp = 0)` returning `{ overflowValue, overflowXp }` (or keeping backward-compatible optional 5th param `totalXp` & `overflowOut` so existing unit tests compile cleanly!).
- **Eliminate All 4 XP Leakage/Stall Paths:**
  1. `applyDamageToNode` kill branch: computes final XP (`node.xpYield * (isPainted ? 1.25 : 1.0)`) and passes it into `shardPool.spawnBurst(...)` instead of calling `awardXp()` directly. Any `240`-slot ring-buffer overflow XP is awarded immediately so dense waves never drop XP.
  2. `Gold Shard Harvester` `siphonNearestShard`: transfers BOTH `slot.value` → `node.baseShards` AND `slot.xpValue` → `node.xpYield`.
  3. **KARA's Harvester Seeker companion** & **Main Cursor Vacuum**: both route absorbed `collectedValue` + `collectedXp` through one shared `absorbShardsAndXp(value, xp)` helper (applying `xpGainMult` + Recon Skill XP bonus **once** cleanly!).
  4. **Banked Multi-Level Sweeps & End-of-Run:** `selectChoiceOffer` and `salvageChoiceOffers` call `tryOpenPendingLevelUp()` after closing so sweeping a pile worth 2+ levels chains seamlessly into the next Level-Up draft + `+1 SP`! `finishRun()`'s `vacuumAllImmediate()` banks currency ONLY and skips triggering level-up modals during `RunSummary`.

### 2.4 Data-Driven 28-Node Tactical Skill Tree (`src/domain/skillTreeRegistry.ts`, `src/ui/TacticalSkillTreeModal.tsx`)
- **Lifecycle:** Run-local tactical RPG build (`unspentSkillPoints` starts at `0`, gains `+1` on every Level-Up, resets on `startRun()`; Title/Summary allows read-only browsing alongside the preserved **20-node Permanent Research Lattice** tab).
- **Exact 28-Node DAG Topology (4 Branches × 7 Nodes across Tiers 1–4):**
  Each branch forms a clean diamond/fork tree:
  - Tier 1 (`parentId: null`): 1 Root node (`maxRank: 3`)
  - Tier 2 (`parentId: root`): 2 Branch A/B nodes (`maxRank: 3`)
  - Tier 3 (`parentId: T2A` / `T2B`): 3 Specialized nodes (`maxRank: 2`)
  - Tier 4 (`parentId: T3 mid`): 1 Capstone node (`maxRank: 1`)
  Total = `4 × (1 + 2 + 3 + 1) = 28` skills!
- **Live Effects Computed in `computeTacticalSkillBonuses(ranks)`:**
  - `Citadel`: Core Max Integrity (`+12/rank`), Turret Fire Rate (`+10%/rank`), Extra Companion Unit (`+1`, clamped to `MAX_TURRETS = 24`), Core Shield Regen Interval, Telemetry Paint Focus Dmg (`+10%/rank`), Kill Repair Nanites, Citadel Bastion Capstone (`+25%` Companion dmg & `+20` Core).
  - `Arsenal`: All Weapon Damage (`+9%/rank`), Weapon Cooldown Speed (`+7%/rank`), Projectile Speed (`+14%/rank`), Area/Splash Radius (`+10%/rank`), Chain Jump Reach (`+18%/rank`), Extra Weapon Effect Stack Cap (`+1/rank`), Hyper-Velocity Capstone (`+1` Pierce & `+1` Split projectile).
  - `Reactor`: Overclock Cooldown Speed (`+10%/rank`), Overclock Radius (`+14%/rank`), Overclock Damage (`+18%/rank`), Bolt Intercept Shield Duration (`+0.8s/rank`), Overclock Hold Charge Speed (`+15%/rank`), Void Leech Heal Threshold (`-1 kill/rank`), Singularity Surge Capstone (Overclock triggers Void pull + double shockwave).
  - `Recon`: Shard Vacuum Radius (`+28px/rank`), Absorbed Shard XP (`+12%/rank`), Scanner Radius (`+14%/rank`), Telemetry Paint Duration (`+0.8s/rank`, wired dynamically into `applyTelemetryPaintSweep`), Crit Chance vs Painted (`+10%/rank`), Tactical Reroll Cache (`+1` reroll immediately + per level-up), Void Mastery Capstone (`+25%` XP & Shards + `+1` Max Active Slot).
- **`HudSnapshot` Additions:** `unspentSkillPoints: number`, `tacticalSkillRanks: Record<string, number>`, `cameraZoom: number`.

### 2.5 Upgraded Enemy Shooter AI & Extended Stages (`src/engine/swarmSimulation.ts`, `src/domain/rogueliteContent.ts`)
- **Zero-GC Movement Out-Param:** Refactor `stepPatternNodeMovement` to write into a pre-allocated `PatternStepOutcome` struct (`hitCore`, `fireBoltCount`, `fireSpread`, `fireSniperLance`).
- **Deterministic Shooter Roles on `NodeSlot`:**
  - Reuse existing `boltCooldown` cleanly (no duplicate timer), plus add `canShoot: boolean`, `isSniper: boolean`, `aimChargeSec: number`.
  - **Swarm Raiders (`square`):** At Stage `>= 2`, `35%` roll `canShoot = true` deterministically via `nextRng()`, firing aimed Void Bolts (`speed 245`, `dmg 4`, `maxAge 9.5s`) when within `720px` of Core (`cooldown 3.6–4.8s`).
  - **Armored Bastions (`hex`):** Fire twin aimed plasma bolts (`speed 220`, `dmg 5`, `spread 0.24 rad`, `cooldown 4.2s`) once inside `780px`.
  - **Void Snipers (`corruptor` with `isSniper = true` spawned in Stages `2–6`):** Add Stage 2 sniper waves (`weights.corruptor = 0.14` in Stage 2). When `node.isSniper === true`, `stepActiveEnemies` bypasses the `255px` close-range Corruptor orbit clamp & `3.2s` tether drain; instead, Snipers patrol `720–1080px` from Core, project a **1.4s crimson `SniperBeamView` sightline**, and fire a high-velocity Void Lance (`ptype = 3`, `speed 540`, `dmg 9`, `radius 10`, `maxAge 4.5s`) interceptable by Overclock or interrupted by Shock/kill!
  - Increase autonomous turret/weapon targeting range from `440–520px` to `760–1150px` (scaled cleanly for `3200×1800` space so perimeter snipers can be engaged once painted or approached!).
- **Extended Standard Stage Timers (`ENCOUNTER_STAGES`):**
  - Sector 1: `90s` | Sector 2: `100s` | Sector 3: `110s` | Sector 4: `115s` | Sector 5: `120s` | Sector 6: `120s`.

### 2.6 Accessible UI, Full `EN/ES/FR/DE` Translation & 4-Step Tutorial (`src/ui/`, `src/i18n/`)
- **Interactive 4-Step Tutorial (`src/ui/TutorialOverlay.tsx`):**
  - Shown once on first run (`settings.tutorialCompleted === false`, suppressed automatically when `?autostart=1` unless `?tutorial=1`), re-openable anytime from **Controls / Help**.
  - Clean chamfered obsidian visual card with icon badge, concise 1–2 sentence plain instruction, step dots (`1/4..4/4`), **Next**, and **Skip** buttons.
- **Modal Pause & Back-Button Integrity (`SignalBreacherApp.tsx`):**
  - Wire `skillTreeOpen` and `tutorialOpen` into `pausedOrModal`, `arenaInteractive`, `Escape` keyboard handler, and Capacitor `backButton` listener.
- **Compact Android HUD (`854×480`):**
  - Place a tiny translucent **`-` `1x` `+`** zoom pill bottom-center/left-top clear of `TouchHudControls`, and show **`SKILLS (+N)`** pulse pill next to `FUSE` when `unspentSkillPoints > 0` (or accessible from Pause menu when `0`).
- **Complete `EN/ES/FR/DE` Localization Parity:**
  - Add typed keys in `src/i18n/types.ts` + all 4 locale dictionaries (`en`, `es`, `fr`, `de`) for: all **28 Tactical Skills** (concise titles + plain 1-line descriptions), branch names, **4 Tutorial steps**, Zoom controls, **Research Lattice** headers/labels, and HUD status chips—verified automatically by the existing `i18n` parity test!
