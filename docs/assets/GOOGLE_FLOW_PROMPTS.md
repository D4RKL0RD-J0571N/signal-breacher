# Signal Breacher v2.0 — Google Flow Art & Audio Asset Prompt Pack

> [!IMPORTANT]
> **Asset Integration Status & Pending Reminder:**
> - **Images Phase:** **8/8 Modular Weapon Chassis PNGs** (`chassis_*.png`) and **10/10 Mutation Trim Overlay PNGs** (`overlay_mod_*.png`) in `public/assets/nanobanana/weapons/` are converted, chroma-keyed, and active in `LayeredWeaponComposer` and live arena turrets!
> - **Audio / Music Reminder:** **5 New SFX MP3s** (`public/assets/audio/sfx/`) and optional **Music Flow OST Free-Roam Remixes** (`public/assets/audio/ost/`) are **queued next once all image work is complete**.

> Whenever you generate remaining overlay PNGs or MP3s in **Google Flow** (Image Flow / Audio Flow) or **Music Flow**, drop them at the exact paths below — no code changes required.

---

## 1. Visual Art Direction & Export Rules

- **Palette:** Nano-etched obsidian tungsten armor (`#151619` / `#2A2F3A`), electric cyan energy telemetry (`#22D3EE`), molten amber/gold capacitor trim (`#F59E0B`).
- **Outer Key Background:** Solid pure flat `#000000` black (`#0E0F11` outer ring max), **zero drop shadows, zero smoke/glow bleeding to canvas edges**, so the runtime edge-BFS chroma-keyer cleanly isolates crisp silhouettes across `64px`/`128px`/`256px` mip buckets.
- **Target Drop-In Directory:** `public/assets/nanobanana/weapons/`
- **Canvas Size:** `512 × 512` PNG (opaque black background, auto-keyed & mip-downscaled at startup).

---

## 2. Modular Weapon Chassis PNG Prompts (`chassis_<id>.png` — ✅ Complete & Active)

Save each file to `public/assets/nanobanana/weapons/chassis_<id>.png`:

| File | Google Flow Image Prompt |
| :--- | :--- |
| `chassis_pulse_projector.png` | `Top-down centered orthographic sci-fi orbital pulse emitter turret ring, brushed dark gunmetal tungsten armorplates, clean chamfered octagon frame with recessed neutral white/silver central energy socket (no color cast so runtime tinting works), crisp hard-surface industrial vector-clean edges, isolated on solid flat pure #000000 black background, zero drop shadow, zero edge glow.` |
| `chassis_turret_rotary.png` | `Top-down centered orthographic twin-barrel autonomous orbital rotary sentry turret, dark obsidian gunmetal housing, recessed neutral silver cooling fins and muzzle rings, high-contrast mechanical panel lines, isolated on solid flat pure #000000 black background, zero fog, zero vignette.` |
| `chassis_coil_pylon.png` | `Top-down centered orthographic triangular capacitor coil pylon with three raised superconducting nodes, matte charcoal alloy plating with crisp geometric bevels, neutral ice-white insulator rings, isolated on solid flat pure #000000 black background, zero outer bloom.` |
| `chassis_beam_emitter.png` | `Top-down centered orthographic precision orbital laser lens projector, elongated faceted dark tungsten chassis with split focusing prisms at the apex, clean hard-surface CAD silhouette, isolated on solid flat pure #000000 black background, zero ground shadow.` |
| `chassis_missile_rack.png` | `Top-down centered orthographic 6-cell micromissile swarm launcher pod, angular aerospace carbon armor with recessed circular launch tubes, crisp industrial stencil detail, isolated on solid flat pure #000000 black background, zero outer haze.` |
| `chassis_saw_satellite.png` | `Top-down centered orthographic quad-wing gyroscopic orbital saw satellite blade rotor, serrated dark titanium perimeter arcs around a compact bearing core, symmetrical hard-surface silhouette, isolated on solid flat pure #000000 black background, zero motion blur.` |
| `chassis_siege_mortar.png` | `Top-down centered orthographic heavy orbital siege mortar cannon carriage, reinforced blast collar and short wide muzzle bore pointing upward, matte tungsten steel with crisp chamfered ribs, isolated on solid flat pure #000000 black background, zero smoke.` |
| `chassis_harvester_bay.png` | `Top-down centered orthographic autonomous seeker-drone launch cradle with dual magnetic clamping arms, dark graphite aerospace hull and bright silver docking rails, symmetrical clean icon silhouette, isolated on solid flat pure #000000 black background, zero outer glow.` |

---

## 3. Mutation Trim Overlay PNG Prompts (`overlay_<mod>.png` — ✅ Complete & Active)

Save optional rim overlays (corner pips / perimeter attachments aligned to a `512 × 512` ring with pure `#000000` interior) to `public/assets/nanobanana/weapons/overlay_<mod>.png`:

| File | Google Flow Image Prompt |
| :--- | :--- |
| `overlay_mod_chain.png` | `Top-down symmetrical pair of miniature high-voltage arc prongs positioned only at top-left and bottom-right corners of a 512x512 square, center completely empty pure #000000 black, crisp electric-cyan tipped alloy hardware on solid #000000 background.` |
| `overlay_mod_pierce.png` | `Top-down sharp tungsten armor-piercing chevron fins positioned strictly at outer four diagonal corners of a 512x512 square, large empty pure #000000 black center, metallic ice-blue edge trim, clean hard-surface frame.` |
| `overlay_mod_split.png` | `Top-down twin tri-prism barrel splitter nozzles positioned at left and right outer perimeter edges of a 512x512 square, pure #000000 black empty center, crisp crimson-amber anodized trim.` |
| `overlay_mod_orbit.png` | `Top-down thin segmented gold orbital stabilizer gimbal ring circling the very outer edge of a 512x512 square, center 70% completely empty pure #000000 black, razor-clean aerospace hardware.` |
| `overlay_mod_ricochet.png` | `Top-down four faceted violet deflector bumper plates placed symmetrically on North/South/East/West perimeter borders, hollow pure #000000 black interior, sharp cybernetic silhouette.` |
| `overlay_mod_detonate.png` | `Top-down heavy reactive armor blast lugs with warning orange vents placed on four corners of a 512x512 frame, hollow pure #000000 black center, zero explosion smoke.` |
| `overlay_mod_homing.png` | `Top-down micro-radar seeker dish fins at four outer diagonal corners of a 512x512 frame, sky-blue optical sensor lenses, empty pure #000000 black middle.` |
| `overlay_mod_overcharge.png` | `Top-down high-voltage gold capacitor bus bars bracketing upper and lower edges of a 512x512 square, empty pure #000000 black center, crisp clean outlines.` |
| `overlay_mod_vacuum.png` | `Top-down curving magenta magnetic gravity collector calipers wrapping left and right outer perimeter borders, open pure #000000 black center.` |
| `overlay_mod_rapid.png` | `Top-down sleek emerald turbine accelerator vents mounted at upper/lower perimeter corners, empty pure #000000 black center, sharp vector-like metallic finish.` |

---

## 4. Google Flow Audio / SFX Prompt Pack (`public/assets/audio/sfx/*.mp3` — ⏳ Reminder Pending)

Save decoded `.mp3` clips (`44.1 kHz` / `48 kHz`, tight leading trim `< 5 ms`, peak normalized to `-1.5 dBFS`, short tails so `AudioAssetBank` stays punchy during bullet-hell waves):

| File | Duration | Google Flow Audio Prompt |
| :--- | :--- | :--- |
| `turret_shot.mp3` | `0.14s` | `Crisp futuristic orbital auto-turret twin pulse shot, tight percussive synthetic punch with subtle metallic click transient, clean tail, no reverb mud, sci-fi arcade bullet-hell SFX.` |
| `beam_hum.mp3` | `0.28s` | `Focused high-tech laser sweeping zap burst, bright harmonic cyan plasma slice with fast attack and quick tight fadeout, cyber-arcade game SFX.` |
| `mortar_blast.mp3` | `0.42s` | `Compact heavy orbital mortar impact thump, punchy sub-bass detonation followed by crisp filtered cyber-shrapnel crackle, clean tight decay, arcade game SFX.` |
| `paint_lock.mp3` | `0.18s` | `Sharp tactical radar telemetry target-lock double chirp, rising crystalline cyan UI sonar ping in two quick 60ms notes, crisp clean sci-fi HUD sound.` |
| `chaos_overclock.mp3` | `0.55s` | `Massive reactor capacitor Overclock shockwave discharge, ascending sub-bass turbine sweep into shimmering electric-amber emp boom, clean sci-fi arcade stinger.` |
