# Signal Breacher — Google Flow Sprite Remake & Animation Pack Tracker

> [!NOTE]
> Batch A (`6` flat-backed weapon & evolution icons) and Batch B (`3` legacy operator portraits + cleaned `AEGIS-9` AI portrait) have been regenerated via **Google Flow**, cleanly alpha-keyed into `256×256` RGBA PNGs in `public/assets/nanobanana/`, and verified live in the Orbital Command HUD, Codex, and Level-Up Holocards.

---

## 1. Completed Google Flow Sprite Remakes (`public/assets/nanobanana/*.png`)

| Target File | Batch | Dimensions | Status |
| :--- | :---: | :---: | :--- |
| `atk_pulse_scanner.png` | Batch A | `256×256` RGBA (edge-keyed transparent) | **Integrated** |
| `atk_nova_detonator.png` | Batch A | `256×256` RGBA (edge-keyed transparent) | **Integrated** |
| `atk_arc_relay.png` | Batch A | `256×256` RGBA (edge-keyed transparent) | **Integrated** |
| `evo_glacial_storm.png` | Batch A | `256×256` RGBA (edge-keyed transparent) | **Integrated** |
| `evo_singularity_virus.png` | Batch A | `256×256` RGBA (edge-keyed transparent) | **Integrated** |
| `evo_tesla_escorts.png` | Batch A | `256×256` RGBA (edge-keyed transparent) | **Integrated** |
| `op_conductor.png` | Batch B | `256×256` RGBA full-bleed bust | **Integrated** |
| `op_salvager.png` | Batch B | `256×256` RGBA full-bleed bust | **Integrated** |
| `op_overclocker.png` | Batch B | `256×256` RGBA full-bleed bust | **Integrated** |
| `relay_ai_portrait.png` | Batch B | `256×256` RGBA holographic core portrait | **Integrated** |

*Plus all `8/8` modular weapon chassis (`chassis_*.png`) and `10/10` mutation trim overlays (`overlay_mod_*.png`) in `public/assets/nanobanana/weapons/`.*

---

## 2. Remaining Static Refinements & Queued Animation Batches (`Batches D–F`)

While Batch C UI Chrome and Batch A+B static sprites are already active in production, the following arena sprite replacements and multi-frame sprite sheets are queued for **Batches D–F** (image/video animation pipeline):

| Target File | Category | Target Specs | Status |
| :--- | :--- | :--- | :--- |
| `breach_core.png` | Core (`512×512`) | Crisp orthographic AEGIS-9 Citadel Core + idle reactor sheet | Queued (Batch D) |
| `data_shard.png` | Pickup (`256×256`) | Floating crystal shimmer / spin sheet | Queued (Batch D) |
| `escort_drone.png` | Companion (`256×256`) | Engine thrust & scanner pulse | Queued (Batch D) |
| `rail_dart.png` | Projectile (`256×256`) | Plasma fin trail sprite | Queued (Batch D) |
| `null_mine.png` | Mine (`256×256`) | Blinking armed trigger cycle | Queued (Batch D) |
| `void_bolt.png` | Enemy Shot (`256×256`) | Crimson void energy bolt | Queued (Batch D) |
| `enemy_square.png`, `enemy_hex.png`, `enemy_gold.png`, `enemy_corruptor.png` | Enemy Fleet | Engine/thruster pulse & sniper charge glow | Queued (Batch E) |
| `elite_aegis.png`, `elite_vortex.png`, `boss_nullifier.png` | Elites & Boss | Phase shift / core charge / shield telegraphs | Queued (Batch E–F) |
| `decor_relay_pylon.png`, `decor_nav_beacon.png`, `decor_orbital_debris.png`, `decor_nebula_cloud.png` | Deep Void Props | Optional animated beacon blink / parallax drift | Queued (Batch F) |

> **Full 24-Clip Audio SFX Pack:** See [`ELEVENLABS_SFX_PROMPTS.md`](./ELEVENLABS_SFX_PROMPTS.md) for weapon, turret, and UI audio assets (`public/assets/audio/sfx/`).
