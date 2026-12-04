# Signal Breacher v2.0 — Procedural Bullet-Hell Arsenal, Autonomous Citadel Systems, Free Roam & Android 60 FPS Design Spec

**Date:** 2026-12-04  
**Baseline:** `main` (`v1.1.0`) · **Reviewed & Hardened Against All Existing Test & Engine Contracts**  
**Architecture:** Composable Procedural Blueprints (`src/domain/proceduralWeapons.ts`) + Separate Companion Pool (`MAX_COMPANIONS = 24`) + Offscreen Mip/Layer Cache + Dual-Tier Zero-GC Pools

---

## 1. Goals & System Overview

1. **Autonomous Citadel Systems & Drag Synergy (`Telemetry Paint`):** Every Operator fields a dedicated, upgradable autonomous defense system (Defense Turrets, Arc Coil Pylons, Harvester Seekers, Thermal Sentries) from second 0 for hands-off idle survival up through Level-Up pauses, while manual drag aiming **Paints** threats so active combination play deals strictly higher focus DPS, crit, and `+35%` Shards / `+25%` XP.
2. **Full Data-Driven Procedural Weapon Generator (`[Chassis × Delivery × Payload × Mutation]`):** Every Level-Up Draft rolls fresh modular procedural weapons alongside classic definitions, backed by composable visual layers (`Chassis + Payload Core + Mutation Trim`) with zero external asset blockers via procedural vector layers and drop-in Google Flow support.
3. **Unified Multi-Effect Stacking & Lv 1+ Fusion:** Fuse from **Lv 1+** across all Operators (`allowFusedReFusion = false` default in Standard for test compatibility, `true` toggleable in Free Roam). Leveling to **Lv 2+** rewards players with `+16%` damage/radius per extra combined level and preserves **all** stacked payloads and mutations up to the mode cap (`4` baseline in Standard, expandable via Research & Draft Passives to `6–8`; configurable up to `Unlimited` in Free Roam).
4. **Free Roam Endless Mode + Pre-Run Customizations Tab:** Endless escalating sectors (`07+`) with configurable max weapons, passives, companions/turrets, effect stack caps, chain-fusion, enemy density, XP multiplier, and custom seed.
5. **Android `60+ FPS` Pipeline:** Eliminates mobile lag by removing `preserveDrawingBuffer: true`, capping default mobile DPR (`1.0x`), pre-caching static backdrop/decor layers, pre-downscaling sprite mipmaps (`64/128/256`) before chroma-keying, removing hot-loop `Set`/`Array`/`getHudSnapshot()` allocations, and scaling WebGL2/engine buffers cleanly for bullet-hell density.

---

## 2. Exact Contracts & Existing-Test Preservation

### A. Operators (`src/domain/rogueliteContent.ts`)
- Add explicit fields on `OperatorDefinition`:
  - `bonusEffectStackCapacity: number` (`1` for `op_salvager` KARA, `0` for others)
  - `fusedDamageMult: number` (`1.15` for `op_salvager` KARA, `1.0` for others)
  - `companionId: OperatorCompanionId` (`'turret_bastion' | 'pylon_vex' | 'harvester_kara' | 'sentry_zero'`)
- Set `minFusionLevel: 1` for **all** `OPERATOR_DEFINITIONS`. Update KARA's `advantage` text to reflect `+1 Effect Stack Capacity & +15% Fused potency` (retaining `maxActiveSlots: 3`, `maxPassiveSlots: 3`, `+2 Rerolls`, `15% shard heal`).
- Standard mode strictly inherits `OperatorDefinition.maxActiveSlots` (`op_salvager = 3` preserved) + in-run `Tactical Rig` passive expansion.

### B. Dedicated Companion / Turret Pool (`src/engine/autonomousSystem.ts`)
- Operator Auto-Systems live in a dedicated **`companions` pool (`MAX_COMPANIONS = 24`)**, separate from `activeAttacks` (`getActiveAttacks().length` at run start remains unchanged, preserving single-weapon tests!).
- **Starting Companion (`level = 1`, `count = 1..2`):**
  - `op_architect` (`turret_bastion`): **Defense Turret** (rotary kinetic/frag shots every `0.55s`)
  - `op_conductor` (`pylon_vex`): **Arc Coil Pylon** (chain shock arcs every `0.70s` + `-0.08s` OC refund)
  - `op_salvager` (`harvester_kara`): **Harvester Seeker** (auto-zaps threats AND sweeps distant shards toward Core when pointer is idle!)
  - `op_overclocker` (`sentry_zero`): **Thermal Sentry** (piercing fire plasma bolts/beams every `0.62s`)
- **Level-Up Offers for Companions & Slot Expansion (`ChoiceOfferKind`):**
  - Add `upgrade_companion`, `infuse_effect` (stacks an extra payload or mutation onto an existing weapon up to `maxEffectsPerWeapon`), plus new `PASSIVE_DEFINITIONS`:
    - `pas_tactical_rig`: `+1 Max Active Weapon Slot` & `+1 Max Companion Slot` per level (`maxLevel: 3`)
    - `pas_effect_matrix`: `+2 Max Effects/Weapon` & `+15% Status Damage/Duration` per level (`maxLevel: 2`)
    - `pas_turret_array`: `+2 Max Companions/Turrets` & `+18% Companion Fire Rate` (`maxLevel: 3`)
- **Active Drag `Telemetry Paint` Synergy (`NodeSlot`):**
  - Add zero-GC scalars to `NodeSlot`: `paintTimer: number`, `leechTimer: number`.
  - Sweeping cursor inside `scannerRadius * 1.15` stamps `paintTimer = 2.5s`.
  - Companions/turrets score `paintTimer > 0` enemies at top priority (`+25%` Focus Damage + `15%` Crit chance at `1.6x`).
  - Eliminating any enemy with `paintTimer > 0` or inside `scannerRadius` grants **`+35%` Shards & `+25%` XP**.
  - Overclock detonates active `paintTimer > 0` marks in radius for `+30%` Shatter Echo bonus damage.

### C. Procedural Weapons, Multi-Effect Stacks & Lv 1+ Fusion (`src/domain/proceduralWeapons.ts`, `src/domain/rogueliteContent.ts`)
- **Expanded Deliveries (`DeliveryType`):**
  Add `'turret_volley'`, `'beam_sweep'`, `'orbital_saw'`, `'mortar_strike'` alongside the original 7 deliveries. Update `MODIFIER_DEFINITIONS[*].compatibleDeliveries` and `SignalBreacherEngine` dispatch.
- **Expanded Status Payloads (`StatusPayloadType` & `PAYLOAD_RULES`):**
  Add `'void_leech'` (`durationSec: 3.0`, `maxStacks: 3`, `colorHex: '#F472B6'`, summary: *Siphons void energy; every 4 threshold kills while leeched restores +1 Core Integrity & +0.6s shield*). Add `leeched: Uint8Array` to `SignalNodeSoAView`. Update `generateChoiceOffers` to draw cleanly from all 5 non-kinetic statuses.
- **Expanded Mutations (`ModifierId`):**
  Add:
  - `'mod_homing'` (`Vector Guidance`: projectiles gently home toward nearest/painted target; `+8% cooldown`, compatible `projectile`, `turret_volley`, `mortar_strike`)
  - `'mod_overcharge'` (`Capacitor Spike`: `+25% direct damage` & `+15% painted bonus`; `+14% cooldown`, compatible all)
  - `'mod_vacuum'` (`Siphon Coil`: kills spawn bonus `+10px` transient pull pulse; `-10% radius`, compatible `pulse`, `nova`, `aura`, `orbital_saw`, `beam_sweep`)
  - `'mod_rapid'` (`Overdrive Cycling`: `-16% cooldown`; `-14% per-hit damage`, compatible all)
- **`AttackInstance` Compatibility & Stack Limit Contract:**
  - Keep `payload: PayloadType` (mirrors primary `payloads[0] ?? 'kinetic'`) and `modifiers: ModifierId[]` (mirrors `mutations`) synchronized!
  - Add `payloads: StatusPayloadType[]` (non-kinetic active payloads stacked on the attack), `fusionTier: number`, and `visualRecipe?: WeaponVisualRecipe`.
  - `maxEffectsPerWeapon` limits combined **`payloads.length + modifiers.length`** (`4` default in Standard Breach, `+1` for KARA, expandable via `pas_effect_matrix` or Research Ring 3 bonus `res_fusion_reroll` `+1`; configurable `4..99` in Free Roam).
- **`fuseAttackInstances(..., allowFusedReFusion = false)`:**
  - Defaults `allowFusedReFusion = false` (`breachDomain.test.ts:104-108` continues passing cleanly!). Free Roam passes `runConfig.allowFusedReFusion`.
  - At **Lv 1 + Lv 1**: merges primary + secondary payloads & modifiers cleanly (`damage * 1.15 * fusedDamageMult`).
  - At **Lv 2+**: `extraLevels = (a.level - 1) + (b.level - 1)` multiplies damage & radius by `1 + extraLevels * 0.16`, merges all stacked `payloads` and `modifiers` cleanly up to `effectiveMaxEffects`, and increments `fusionTier`.
- **Research Lattice Integrity (`20` nodes intact):**
  - Keep exact `UPGRADE_NODES` count (`20`, `5` per branch) so all Research Lattice DAG tests & Cloud Save v2 remain 100% compatible; `res_fusion_reroll` additionally awards `+1` baseline Effect Stack Cap (`effectStackCapBonus: 1` on `EffectiveResearchProfile`).

### D. Free Roam Endless Mode & Pre-Run Customizations (`src/persistence/runConfigStore.ts`)
- `GameModeId = 'standard' | 'free_roam'`.
- `RunCustomizationConfig`: `{ maxActiveSlots, maxPassiveSlots, maxTurrets, maxEffectsPerWeapon, allowFusedReFusion, enemySpawnMult, xpGainMult, minFusionLevel, seedOverride }` stored safely in `localStorage` (`signal_breacher_run_config_v1`).
- In `free_roam`: sectors advance endlessly (`Sector 07, 08, ...` using deterministic scaling `hpScale = 1 + (stage - 6) * 0.35`, periodic boss waves every 3 stages, `60s` extraction checkpoints). Free Roam runs award banked shards (`50%` extraction efficiency on loss, `100%` on extract) & Codex discovery logs, while Standard Breach achievements/victories remain protected to Standard runs.
- `TitleAndSummaryOverlays.tsx` formats endless stage numbers (`Sector 07 (ENDLESS)` instead of hardcoded `/06`).

### E. Android `60+ FPS` Optimization & Layered Composer
1. **Zero-GC Hot-Loop Fixes:**
   - Pre-allocate `chainVisited = new Uint8Array(MAX_NODES)` + monotonic `chainVisitStamp` in `SignalBreacherEngine` (eliminating `new Set()` in `triggerChainArcs()`).
   - Cache attack flags (`payloadMask`, `pierceLeft`, `ricochetLeft`, `detonateOnKill`, `homingStrength`) on `ProjectileSlot` (eliminating `activeAttacks.find(...)` in `stepProjectiles()`).
   - Eliminate per-frame `[n.x, ...]` array allocations in `fillTelegraphAndTrailSoA()` and tuple allocations in `WebGL2InstancedSignalRenderer.packFx()`.
   - Replace per-frame `getHudSnapshot()` heap cloning inside `SignalBreacherApp.tsx` RAF with zero-alloc `engine.peekMoodTelemetry()`, and throttle `getHudSnapshot()` UI state updates cleanly (`100ms` during combat; immediate on phase/choice transitions).
2. **Expanded Pool & WebGL2 Budgets:**
   - `MAX_NODES = 128` (replace `Math.hypot` with squared-distance checks in inner loops).
   - `MAX_PROJECTILES = 384`, `MAX_DRONES = 24`, `MAX_COMPANIONS = 24`, `MAX_BEAMS = 32`, `MAX_SAWS = 16`, `MAX_FX = 1024`, `MAX_INSTANCES = 4096`.
   - Cyclic spawn guard `MAX_PROJECTILES_PER_TICK = 28` prevents frame spikes if 16 simultaneous rapid weapons trigger on the exact same step.
3. **WebGL2 / Canvas2D & Live Quality Switching:**
   - Remove `preserveDrawingBuffer: true` from WebGL2 initialization.
   - Add `renderQuality: 'auto' | 'performance' | 'crisp'` to `GameSettings` (`default: 'auto'`, sanitized cleanly for old saves):
     - `'auto'`: `1.0` DPR on touch/compact mobile screens (`1280×720`), `Math.min(2, devicePixelRatio)` on desktop.
     - `'performance'`: `0.85` DPR (`~1088×612`).
     - `'crisp'`: `Math.min(2, devicePixelRatio)`.
   - Add live `updateDpr(dpr)` methods on `WebGL2InstancedSignalRenderer` & `CanvasOverlayRenderer`.
   - Add **`StaticBackdropCache`** (pre-bakes backdrop image + non-rotating `below_grid` props + fallback grid into an offscreen `<canvas>`, invalidating only on theme/decor/DPR/artMode change) and **`SpriteAtlasLoader` mip buckets (`64 | 128 | 256`)** downscaling *before* edge-BFS keying (`getDrawable(slotId, bucket?)`).
4. **`LayeredWeaponComposer` (`src/assets/layeredWeaponComposer.ts`) & `weaponLayerRegistry.ts`:**
   - Leaves `ASSET_SLOT_DEFINITIONS.length === 37` intact (`assetPackRegistry.test.ts` stays green!).
   - Composites `[Base Chassis Layer (PNG or Crisp Vector) + Payload Core Glow + Mutation Rim/Tier Halo]` once per unique `WeaponVisualRecipe` key into a cached offscreen `<canvas>` & UI `dataURL` icon (returning fallback cleanly if canvas is unavailable in Node unit tests).
5. **UI, I18n & Audio Plumbing:**
   - Update `SignalAudioEvent`, `AUDIO_SFX_URLS`, and `SynthAudio` with `turret_shot`, `beam_hum`, `mortar_blast`, `paint_lock`, `chaos_overclock` (synthesized cleanly with zero missing assets until MP3s are added).
   - Add all new `TranslationDictionary` keys evenly across `en.ts`, `es.ts`, `fr.ts`, `de.ts` and compact HUD weapon pills on `854×480` when `activeAttacks.length > 4`.
   - Write companion `docs/assets/GOOGLE_FLOW_PROMPTS.md` with exact copy-paste prompts matching Signal Breacher's style for chassis layers, payload overlays, and SFX/stingers.

---

## 3. Execution Order
1. **Milestone 1 — Android `60+ FPS` & Zero-GC Engine/Renderer Foundation:** `rendererTypes.ts`, `settingsStore.ts`, `spriteAtlasLoader.ts`, `staticBackdropCache.ts`, `webgl2SignalRenderer.ts`, `canvasOverlayRenderer.ts`, `swarmSimulation.ts`, `effectsManager.ts`.
2. **Milestone 2 — Domain Core (Procedural Weapons, Multi-Effect Stacking, Lv 1+ Fusion, Companions, Free Roam Config):** `proceduralWeapons.ts`, `rogueliteContent.ts`, `breachDomain.ts`, `runConfigStore.ts`, `cloudSaveBridge.ts`, `i18n/*`.
3. **Milestone 3 — Engine Simulation (`Telemetry Paint`, Companions, New Deliveries/Payloads/Mutations, Endless Waves, Zero-GC Loops) & Audio (`synthAudio.ts`, `ostRegistry.ts`).**
4. **Milestone 4 — Layered Asset Composer, UI (`FreeRoamCustomizerModal`, Choice Cards, Compact Multi-Weapon HUD, Settings Render Quality) & Google Flow Prompt Pack (`docs/assets/GOOGLE_FLOW_PROMPTS.md`).**
5. **Milestone 5 — Comprehensive Tests (`node:test`), Playwright Android Mobile QA (`854×480` & chaos load), Incremental Android APK Rebuild & Push.**
