# Signal Breacher — itch.io Storefront & Upload Guide (`v2.6.0`)

## Recommended itch.io Project Settings
- **Title:** Signal Breacher
- **Kind of project:** HTML5
- **Upload file:** `release/Signal-Breacher-v2.6.0-Itchio.zip` (generated via `npm run package:itch`; `index.html` and `./assets/` live directly at zip root)
- **Embed options:**
  - **Viewport dimensions:** `1280 × 720`
  - **Automatically start on page load:** Optional (Orbital Command Title Bridge loads in `<1s`)
  - **Fullscreen button:** Enabled
  - **Mobile friendly:** Enabled (Drag-to-Aim, Two-Finger Pinch Zoom, `0.28s` Hold-to-Overclock pad & compact mobile HUD)
  - **SharedArrayBuffer support:** Not required
- **Media Assets:**
  - **Cover Image (`630×500`):** `docs/itch/cover-630x500.png`
  - **Header Banner (`960×240`):** `docs/itch/banner-960x240.png`
  - **Storefront Screenshots:** `docs/images/screen-title.png`, `docs/images/screen-combat.png`, `docs/images/screen-level-cards.png`, `docs/images/screen-comms.png`, `docs/images/screen-settings.png`, `docs/images/screen-sector-pan.png`, `docs/images/screen-skill-tree.png`, `docs/images/screen-android-touch.png`

---

## Copy-Paste Storefront Description

### Defend Relay Station AEGIS-9 in the Deep Void
Command **Relay Station AEGIS-9** across a **`3200 × 1800` Deep Void** sector against coordinated *Galaga* / *Astro-Avenger* alien armadas, active plasma gunship formations, outer-perimeter **Void Snipers**, and the 3-phase **Nullifier Sovereign**.

Pan and zoom freely across the sector using your **Live Sector Radar**, sweep **Telemetry Paint** across enemy formations, vacuum dropped **Data Shards** to control when you level up, invest Skill Points into a **28-Node Wired Tactical Skill Tree**, and forge irreversible **Lv 1+ Weapon Fusions**.

### Key Features (`v2.6.0`)
- **Free Deep Void Camera & Interactive Sector Radar:** Pan anywhere past AEGIS-9 with **WASD / Arrows**, **Right/Middle-Click Drag**, **Edge-Scroll**, or by clicking/dragging the glowing **Sector Radar** (`0.40x–2.0x` zoom, `C` / `Home` Core recenter, off-screen threat & base chevrons).
- **Galaga & Astro-Avenger Armada AI:** Enemy waves swoop in and hold synchronized **Crescents**, **V-Wedges**, **Broadside Phalanxes**, and **Sniper Screens**, firing readable plasma volleys from Sector 1 onward while launching curving swoop-and-return attack runs.
- **Shard-Controlled XP & 28-Node Skill Tree:** Absorb Data Shards to pace your own level-ups, earning **+1 SP** per level across 4 tactical branches (`Citadel`, `Arsenal`, `Reactor`, `Recon`) alongside the permanent **20-Node Radial Research Lattice**.
- **Hard-Sci-Fi Orbital Command UI & 15-Plate Titanium Chrome:** Bespoke brushed-titanium HUD bezels, holocard draft frames, hardware calibration sliders, toggle switches, chevron dropdowns, dual-window comms console, remastered Google Flow portraits & transparent weapon sprites, live **`SPR` ↔ `SDF`** pipeline switcher, desktop **SSAA Supersampling (`1.5×–2.5×`)**, and **Endless Free Roam Customizer** (`2..99` bays & effects).
- **10-Track Music Flow OST, 4-Tab Studio & 4 Languages (`EN/ES/FR/DE`):** Dynamic soundtrack + 20 sliced SFX/stingers + 3 synth modes, live asset/prop/shader modding (`Mod Pack v2`), and FNV-1a Cloud Save v2.

### Controls
- **Mouse / Touch Drag:** Aim Scanner, Telemetry Paint & Magnetic Shard Vacuum
- **`WASD` / Arrows / Right-Click Drag / Sector Radar:** Free-pan across the `3200 × 1800` Deep Void (`C` or `Home` recenters on AEGIS-9)
- **Mouse Wheel / Pinch / Radar `−` `+`:** Smooth zoom (`0.40x` full sector – `2.0x` close-up)
- **Left-Click / `Space` / `HOLD OC` Pad:** Fire & hold **Overclock Pulse** (intercepts enemy Void Bolts & boosts shard magnet `+28%`)
- **`1` / `2` / `3`:** Pick Level-Up upgrade cards · **`K`:** Tactical Skill Tree · **`F`:** Fusion Lab · **`P` / `Esc`:** Pause · **`M`:** Mute
