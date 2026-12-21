# Design System — DOUBLE2 (D2)

Comic-realistic Tokyo subway noir atmosphere fused with frosted-glass modern streaming ergonomics for **Jellyfin Desktop App (Qt 5.15 / Chromium 83)**, **Jellyfin Android App WebView**, and Desktop/Mobile browsers.

## 1. Visual World & Zero-Blue Palette Tokens

| Token | Value | Role |
|---|---|---|
| `--d2-obsidian` | `#090a0f` | Primary canvas ground |
| `--d2-ink` | `#050609` | Comic stroke & deep shadow |
| `--d2-glass` | `rgba(12, 14, 20, 0.80)` | Frosted floating capsules & controls |
| `--d2-glass-strong` | `rgba(10, 12, 18, 0.94)` | Dropdowns, Quick-View sheet & drawer |
| `--d2-red` | `#dc1428` | Primary accent (CTAs, active tabs, BD badge, rail) |
| `--d2-red-bright` | `#ff243a` | Progress bar, live pulse, focus ring |
| `--d2-white` | `#f5f6fa` | Ink typography & speech bubbles |
| `--d2-muted` | `#9ba1b2` | Secondary metadata & inactive controls |
| `--d2-gold` | `#f5c518` | Rating stars, Lucky dice, mascot SFX |

*(Zero blue/cyan accents anywhere — all native Jellyfin/MUI primary tokens are overridden to crimson.)*

## 2. Bespoke Comic-Realistic Raster Assets (`assets/`)

- `assets/subway-station-bg.jpg` — Moody straight-on Tokyo underground subway tunnel wall (concrete ribs, conduits, dim tungsten strip lights) anchoring the upper hero zone.
- `assets/tokyo-city-bg.jpg` — Elevated inked Tokyo/Shibuya night cityscape fading in for scrolling media rows below.
- `assets/subway-train-side.png` — Orthographic gunmetal-crimson commuter train cars taller than the gate so roof/windows visibly pass above & behind the platform gate.
- `assets/d2-logo.png` — Skewed Kasumi-inspired comic frame with halftone `D2` monogram and Jellyfin prism.

## 3. Core Systems

- **Dynamic Island (`#d2-island`):** Compact frosted pill (`Home`, `Categories ▾` dropdown toggle, expandable Romaji Search, `Lucky`) with tight gap above the hero (`74px` top pad). Slides up cleanly on scroll down (`body.d2-nav-hidden`) and springs back down from the top on scroll up.
- **Drag-and-Drop Morgana Mascot (`#d2-mascot`):** All 8 reactive scenarios (`patrol`, `search-peek`, `nap`, `pet-react`, `train-spotter`, `lucky-hype`, `night-owl`, `popcorn-watch`) plus `dragged` and `returning` — drag him anywhere on screen and he walks/hops back onto the Dynamic Island rim. Non-blocking comic bubble sits beside him above the island rim (flips left past `55%`).
- **Subway Platform Screen Gate Hero (`.d2-hero-gate`):** Open `76px` upper tunnel clearance above the digital ad banner so the passing train is unmistakably visible above & behind the gate. Realistic soft volumetric tungsten/crimson blurred light washes replace flat skewed bars. Left/right arrows stay hidden until hover. Bottom-pinned hero content guarantees `PLAY LATEST`, `QUICK VIEW`, and `Favorite` are always visible.
- **Bounded Swipeable Quick-View Modal:** Max `12` unique related shows per swipeable deck (never `1 / 100`), peeking adjacent cards, pointer drag with `user-select: none` & `removeAllRanges()` (zero accidental text highlight), inline Season tabs + 1-click Episodes, `↗` full-page & `i` episode-page escape hatches.
- **Sidebar & Mobile App Support:** Styled `.mainDrawer` / `.MuiDrawer-paper` with `D2` header, frosted MUI menus/dialogs, stale cached `.p5-*` suppression, and complete mobile bottom pill dock (`Home`, `Search`, `Categories` sheet, `Lucky`) + 2-column `My Media` 3D flip cards.
