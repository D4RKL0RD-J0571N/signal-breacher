# Signal Breacher — Google Flow Custom UI Chrome Inventory & Prompts

> **Status (`v2.6.0+`):** All **15 bespoke brushed-titanium UI chrome plates** (`4` original HUD bezels + `11` Batch C controls, modals, cards, comms, and mobile touch plates) have been generated in **Google Flow**, cleanly alpha-keyed (with transparent hollow viewports where noted), optimized into `public/assets/ui/*.png`, and wired live via [`src/ui/TacticalControls.tsx`](../src/ui/TacticalControls.tsx).

> **Shared Style Anchor:** Hard-sci-fi military orbital command UI chrome (*Homeworld 3* / *Everspace 2* / *Halo UNSC*), machined dark brushed gunmetal titanium (`#10151e` to `#1d2636`), 45-degree chamfered corner bevels, hairline amber (`#f59e0b`) and orbital cyan (`#38bdf8`) micro-trim accents, flat orthographic front-on UI asset isolated on solid pure `#000000` black background, zero baked text or numbers.

---

## Complete Production Chrome Registry (`public/assets/ui/*.png`)

| Asset File | Dimensions | Keying Mode | UI Hook / Component | Primary Role |
| :--- | :--- | :--- | :--- | :--- |
| `ui_hud_plate.png` | `1024×378` | Edge-keyed | `SignalBreacherApp` | Top-center AEGIS-9 Core Hull Integrity & Sector Clock Bridge |
| `ui_radar_bezel.png` | `768×441` | Outer + hollow center | `TacticalRadarMinimap` | Framing bezel around live 20 Hz Sector Radar canvas |
| `ui_weapon_socket.png` | `640×228` | Edge-keyed | `SignalBreacherApp` | Bottom-left Modular Weapon Hardpoint Bay frame |
| `ui_boss_bar_frame.png` | `1024×225` | Edge-keyed | `SignalBreacherApp` | Winged Nullifier Sovereign Boss Integrity Crown |
| `ui_sector_badge.png` | `640×308` | Outer only (carbon face kept) | `SignalBreacherApp` | Top-left Sector / Level / Companion badge with recessed XP slot |
| `ui_modal_frame.png` | `1024×590` | Outer + hollow center | `TacticalModalFrame` | 9-sliced console bezel across Settings, Pause, Summary, Studio, Customizer & Choice modals |
| `ui_holocard_frame.png` | `571×768` | Outer + hollow center | `TacticalHoloCard` | 9-sliced amber/cyan holocard frame for Level-Up Upgrade Draft cards |
| `ui_comms_panel.png` | `1024×390` | Outer + dual hollow windows | `StoryBeatOverlay` | Dual-viewport transmission console framing AI/Operator portraits & dialogue |
| `ui_dropdown_frame.png` | `768×291` | Outer + hollow center | `TacticalSelect` | 9-sliced brushed titanium select bar with chevron trigger across Settings |
| `ui_slider_track.png` | `768×160` | Outer only (slot kept) | `TacticalSlider` | Millimetric calibration rail across Settings, Free Roam & Studio |
| `ui_slider_thumb.png` | `128×128` | Outer only | `TacticalSlider` | Hexagonal metallic fader knob with illuminated amber bar |
| `ui_toggle_frame.png` | `384×184` | Outer + hollow stadium slot | `TacticalToggle` | Hardware toggle bezel across Settings, Free Roam, Title Overdrive & Studio |
| `ui_btn_primary.png` | `640×242` | Outer only | `TacticalActionButton` (`primary`) | Warm anodized bronze/amber CTA (`Enter Breach`, `Resume`, `Fuse`, `Next`) |
| `ui_btn_tactical.png` | `640×243` | Outer only (9-sliced border) | `TacticalActionButton` (`tactical`) | Machined gunmetal secondary action plate (`Research Lattice`, `Close`, `Skills`) |
| `ui_touch_oc_pad.png` | `256×256` | Outer only (reactor dial kept) | `TouchHudControls` | Android landscape circular `HOLD OC` reactor trigger bezel |

---

## Original Prompts Reference (HUD Core Plates 1–4)

1. **`ui_hud_plate.png` (`1024×378`)**: Front-on orthographic 2D sci-fi game HUD panel frame, wide horizontal rectangular command telemetry plate with crisp 45-degree chamfered outer corners, dark brushed gunmetal titanium chassis, thin recessed beveled metallic border, subtle amber-gold micro accent ticks on the left and right edges, dark semi-hollow interior center ready for HUD text overlay, zero text, zero numbers, pure solid `#000000` black background.
2. **`ui_radar_bezel.png` (`768×441`)**: Front-on orthographic 2D sci-fi game UI minimap bezel frame, 16:9 widescreen rectangular tactical radar housing with 45-degree chamfered corners, machined dark gunmetal titanium outer casing, thin glowing orbital cyan (`#38bdf8`) inner targeting rim and tiny calibration corner brackets, completely empty pure black transparent-ready center screen, zero text, zero numbers, `#000000` background.
3. **`ui_weapon_socket.png` (`640×228`)**: Front-on orthographic 2D sci-fi game UI weapon slot socket frame, sleek horizontal chamfered metallic card housing for a starship weapon bay, brushed dark titanium frame with recessed square icon dock on the left side and subtle diagonal industrial venting notches on the right corner, faint amber-gold hairline highlight along the top bevel, hollow dark interior, `#000000` background.
4. **`ui_boss_bar_frame.png` (`1024×225`)**: Front-on orthographic 2D sci-fi game UI boss health bar casing, ultra-wide symmetrical armored metallic HUD frame with sharp angular wingtip flanges on left and right ends, dark brushed titanium steel with crimson-rose (`#f43f5e`) warning hazard chevrons flanking an empty recessed horizontal gauge channel in the center, zero text, `#000000` background.

---

## Batch C Controls & Dialog Prompts Reference (Plates 5–15)

5. **`ui_sector_badge.png`**: Compact 16:9 winged dark brushed-titanium sector readout badge with top-left structural mount flange, small warm amber LED header indicator, deep matte carbon center display face, and thin recessed horizontal bottom progress bar slot, isolated on `#000000`.
6. **`ui_modal_frame.png`**: 16:9 orthographic orbital command console modal frame with reinforced bolted steel corners, thin glowing amber top status strip, hairline orbital cyan L-brackets in lower corners, and huge empty pure `#000000` transparent center window.
7. **`ui_holocard_frame.png`**: Vertical 3:4 sci-fi upgrade holocard bezel frame with glowing segmented amber capacitor tube header, brushed steel bevels, electric cyan corner circuit accents at the bottom, and empty `#000000` center viewport.
8. **`ui_comms_panel.png`**: 21:9 wide military radio communications deck frame featuring a square pure `#000000` hollow portrait bay on the left and a wide `#000000` hollow dialogue viewport on the right bordered by brushed gunmetal steel and cyan corner ticks.
9. **`ui_dropdown_frame.png`**: 21:9 wide dark gunmetal dropdown bezel with bronze left accent trim, empty pure `#000000` center field, and right-side metallic down-chevron trigger button, isolated on `#000000`.
10. **`ui_slider_track.png` & `ui_slider_thumb.png`**: 21:9 horizontal brushed-titanium rail with millimetric calibration ticks above a dark recessed groove and cyan endcaps; paired with a matching 1:1 hexagonal brushed-steel fader thumb with vertical amber LED core.
11. **`ui_toggle_frame.png`**: 16:9 miniature brushed-steel faceplate with hex bolts left/right and a clean hollow pill stadium cutout in the center on `#000000`.
12. **`ui_btn_primary.png` & `ui_btn_tactical.png`**: 21:9 chamfered primary CTA plate in brushed anodized bronze/amber with glowing amber top lip and heavy steel side brackets; paired with a dark gunmetal secondary tactical action bezel with cyan corner micro-ticks.
13. **`ui_touch_oc_pad.png`**: 1:1 top-down circular brushed-titanium reactor trigger dial with 8 machined outer grip lugs, segmented glowing amber power ring, and dark circular brushed steel center face on `#000000`.
