# Signal Breacher — Computer-Vision-Driven Theme System, UI De-Blueing & Faction Art Overhaul Design Spec

**Date:** 2026-12-04  
**Branch:** `game_polish_and_design`  
**Audit Baseline:** [`cv_visual_audit_report.md`](C:/Users/Jostin/.gemini/antigravity/brain/1cf9422b-c568-46da-b8c8-e57a962314e7/cv_visual_audit_report.md)

---

## 1. Empirical Problem Statement (Computer Vision Audit Findings)

Programmatic OpenCV + `CIELAB ΔE2000` inspection of Signal Breacher screenshots and all 37 PNG assets surfaced three concrete visual issues:

1. **Dark Surface Blue/Navy Cast (`99.1%–99.9%`):** Hardcoded `#0B0E14` / `#07090E` navy backgrounds, Tailwind `slate-*` panels (`233` occurrences), and hardcoded GLSL grid/background vectors (`backdropShader.ts`) tint virtually every dark surface pixel toward blue (`B - R >= 3`).
2. **Bright Highlight Monochrome (`83.8%–86.0%` Cyan/Blue in Combat & Studio):** `cyan` (`92` occurrences) dominates chrome, reticle, Core, HUD badges, and basic Stage 1 threats (`0.0%` red highlight presence in Stage 1 combat captures).
3. **Friend-vs-Foe Color Collision & 17 Flat Placeholders:**
   - `enemy_square` vs `breach_core` measured **`ΔE2000 = 9.7`** (both `100%` cyan).
   - `enemy_hex` vs `atk_arc_relay` measured **`ΔE2000 = 3.5`** (both cool indigo).
   - `17 / 37` sprites (`< 30 KB` + low interior Laplacian variance or boxed opaque dark frames) remain flat geometric SVG placeholders mixed alongside high-detail NanoBanana sprites.

---

## 2. Architecture: Semantic `ThemeRegistry` (`src/themes/`)

Pure TypeScript registry (`0` React / `0` DOM coupling in definitions, plus a small DOM CSS-variable applier helper):

- `ThemeId`: `'carbon_amber' | 'titanium_aerospace' | 'crimson_breach' | 'crt_phosphor'`
- `ThemeDefinition`:
  - `id`, `name`, `tagline`
  - **UI Tokens (`ui`):** `bgVoid`, `bgSurface`, `bgElevated`, `bgInput`, `borderSubtle`, `borderAccent`, `textPrimary`, `textSecondary`, `textMuted`, `accentPrimary`, `accentPrimaryContrast`, `accentSecondary`, `accentSecondarySoft`, `accentDanger`, `accentSuccess`
  - **Backdrop / WebGL2 Uniforms (`shader`):** `bgBaseRgb`, `bgContrastRgb`, `gridRgb`, `coreGlowRgb`, `starRgb`
  - **Arena Canvas Palette (`arena`):** `reticlePrimary`, `reticleSecondary`, `reticlePulse`, `coreShield`, `shardFill`, `droneFriendly`, `threatPrimary`, `threatHeavy`, `threatHarvester`, `threatBoss`, `voidBolt`
- **CSS Variable Mapping (`applyThemeToDocument`):** Sets `--sb-*` variables on `document.documentElement` (`src/index.css`) so all React/Tailwind UI, scrollbars, sliders, borders, cards, and Studio tabs inherit active theme tokens seamlessly without `slate-*` / `cyan-*` hardcodes.
- **Persistence & Mod Pack v2:** `GameSettings.themeId` (`default: 'carbon_amber'`) persisted in `settingsStore.ts`, switchable live inside Settings & Studio → Shaders & FX, and bundled inside `StudioModPackV2`.

---

## 3. UI & Gameplay Faction De-Blueing Rules

- **Neutral Carbon Foundation (Default `carbon_amber`):** Surfaces `#0E0F11`, `#151618`, `#1C1E22` (`|B - R| <= 2`), hairline borders `#2A2C32`, primary text `#F4F4F5`.
- **Player / Station AEGIS-9 Role:** Titanium Ivory (`#E5E7EB`) + Signal Amber (`#F59E0B`) for primary CTAs, Breach Core shield rings, Escort Drones, targeting reticle, and collected Data Shards (`#FBBF24`).
- **Nullifier Armada Role (`src/domain/breachDomain.ts`, `src/engine/signalBreacherEngine.ts`):**
  - `square` shifted from cyan (`#22D3EE`) → **Crimson-Coral (`#FB7185`)**
  - `hex` shifted from indigo (`#818CF8`) → **Rust-Orange Armored (`#EA580C`)**
  - `elite_aegis` shifted from periwinkle (`#818CF8`) → **Imperial Rose-Crimson (`#E11D48`)**
  - `corruptor` / `boss_nullifier` (`#F43F5E`) & `elite_vortex` (`#D946EF` Void Magenta)
- **Reserved Cyan Budget (`<= 20%`):** Cyan (`#38BDF8`) reserved purely for **Cryo / Arc elemental weapon effects** (`freeze` / `shock`).

---

## 4. NanoBanana Faction Art Overhaul (`19` Rebuilt Sprites + Backdrop Re-Grade)

All replacement sprites use top-down orthogonal 2D scifi hard-surface game art on clean `#000000` outer backgrounds (converted with edge-BFS transparency keying, no opaque rectangular icon borders):

- **AEGIS-9 Station & Player Gear (`5`):** `breach_core.png`, `escort_drone.png` (nose pointing `+X` / `0 rad`), `data_shard.png`, `rail_dart.png`, `null_mine.png`.
- **Nullifier Armada Raiders (`6`):** `enemy_square.png` (crimson swarm interceptor, zero cyan), `enemy_hex.png` (heavy bronze-crimson siege bastion barge), `enemy_corruptor.png`, `elite_aegis.png`, `elite_vortex.png`, `boss_nullifier.png`.
- **Operator (`1`):** `op_architect.png` (painted cyberpunk engineer portrait matching `op_conductor` / `op_salvager` / `op_overclocker`).
- **Arsenal & Evolution Icons (`7`):** `atk_rail_dart.png`, `atk_cryo_lance.png`, `atk_drone_swarm.png`, `atk_null_mines.png`, `atk_blight_weaver.png`, `evo_cinder_barrage.png`, `evo_prism_annihilator.png`.
- **Backdrop (`1`):** Subtle color-balance re-grade of `arena_backdrop.png` removing the blue/slate tint toward neutral obsidian carbon gunmetal.

---

## 5. Verification & CV Acceptance Targets

1. `npm run lint`, `npm test` (including new `themeRegistry` & CIELAB separation tests), and `npm run package:all` exit `0`.
2. Re-run `cv_audit.py` on regenerated assets & fresh headless Playwright `:4173` captures verifying:
   - `0 / 37` placeholder sprites remain.
   - Dark surface blue cast on `carbon_amber` drops from `99.1%–99.9%` down to `< 10%`.
   - Bright highlight blue/cyan share drops from `83.8%–86.0%` down to `<= 20%`.
   - Minimum Enemy-vs-Station `CIELAB ΔE2000 >= 40.0` (eliminating `9.7` and `3.5` collisions).
