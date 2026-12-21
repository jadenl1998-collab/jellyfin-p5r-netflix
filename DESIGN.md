# Design System — DOUBLE2 (D2) v2

Comic-realistic Tokyo noir atmosphere fused with frosted-glass modern streaming ergonomics for Jellyfin 12.x (`DOUBLE2`).

## 1. Visual World & Palette Tokens

| Token | Value | Role |
|---|---|---|
| `--d2-obsidian` | `#090a0f` | Primary canvas ground beneath inked Tokyo skyline |
| `--d2-ink` | `#050609` | Deep shadow & comic stroke anchor |
| `--d2-glass` | `rgba(13, 16, 24, 0.72)` | Frosted floating capsules, Dynamic Island, controls |
| `--d2-glass-strong` | `rgba(12, 14, 21, 0.88)` | Quick-View sheet & search dropdown surface |
| `--d2-rim` | `rgba(255, 255, 255, 0.12)` | Crisp 1px specular glass border |
| `--d2-red` | `#dc1428` | Secondary accent — Play CTAs, active tabs, ransom lead tiles, train stripe |
| `--d2-red-bright` | `#ff263d` | Hover glow, progress bar, live dot |
| `--d2-white` | `#f7f8fc` | Primary ink typography & speech bubbles |
| `--d2-muted` | `#9da4b8` | Secondary metadata & inactive nav |
| `--d2-gold` | `#f5c518` | Rating stars, Lucky dice accent, mascot alert SFX |
| `--d2-cyan` | `#59d2ff` | `BD` edition badge & mascot eyes |

## 2. Typography

- **Display / Ransom Titles / Numbers:** `Anton`, `Barlow Condensed`, `Noto Sans JP`
- **UI & Japanese Titles:** `Inter`, `Noto Sans JP`, system-ui (`font-variant-numeric: tabular-nums`)
- Ransom-note section headings preserve P5's tilted cutout letter tiles while wrapping each word in `.d2-blk-word` (`white-space: nowrap`) so mobile widths never split a word mid-letter.

## 3. Bespoke Comic-Realistic Raster Assets (`assets/`)

All generated specifically for DOUBLE2 in high-contrast ink/halftone style (referenced via relative CSS URLs `./assets/...` and auto-detected `ASSET_BASE` in JS):

- `assets/d2-logo.png` (640×522 transparent PNG) — Skewed Kasumi-inspired trapezoidal comic frame (thick black ink outer border, crisp white inner border, crimson `#dc1428` interior) with manga-inked halftone `D2` monogram and faceted Jellyfin teardrop prism bursting out.
- `assets/tokyo-city-bg.jpg` (16:9 dark monochrome JPG) — Elevated inked Tokyo/Shibuya night cityscape with skyscrapers, rail viaducts, and Tokyo Tower silhouette.
- `assets/subway-train-side.png` (1344×257 transparent PNG) — Dead-straight orthographic side profile of brushed gunmetal-silver commuter subway cars with crimson waist stripe and warm glowing interior passenger windows.

## 4. Core Components & Interaction Systems

### Dynamic Island Top Bar (`#d2-island-shell`)
- Left: Skewed `D2` comic logo (`.d2-brand-btn`, links to `#/home`) + Jellyfin drawer button.
- Center: Floating smoked-glass Dynamic Island (`#d2-island`) flanking the expandable Romaji search input with `Home`, `Airing`, `Anime` (left) and `Movies`, `Favs`, `Lucky` (right).
- Shortcuts: `Ctrl+K` / `/` focuses search; `ArrowUp` / `ArrowDown` + `Enter` selects Romaji results; `Escape` cancels pending debounce, clears query, closes dropdown, blurs input, and resets mascot.
- Right: Native Jellyfin utility pills (SyncPlay, Cast, User avatar) styled as matching smoked glass.

### Interactive 8-Scenario Morgana Mascot (`#d2-mascot`)
Perched on the top rim of `#d2-island` with unclipped headroom (`top: 28px` island offset) and comic speech bubble opening cleanly below him:
1. `patrol` — Walks smoothly left/right across the island rim with alternating paw frames and tail sway.
2. `search-peek` — Runs above the search input on focus/typing, peering down with `?` and updating on match count (`Found N!`).
3. `nap` — After 25s idle, curls up with floating `Zzz` (moving over or clicking startles him awake).
4. `pet-react` — Click reactions cycling P5R-inspired lines and heart SFX (`♥`).
5. `train-spotter` — Triggered via `d2:train-pass` CustomEvent whenever the hero subway train passes behind the gate (`"Train incoming!"` + `!!`).
6. `lucky-hype` — Triggered on hovering/clicking the `Lucky` dice button (`★` jump/flip).
7. `night-owl` — Late-night check (23:00–04:00 local time, or click cycle) delivering `"Aren't you tired? ...Okay, one more ep."` (`☽`).
8. `popcorn-watch` — Active while the Quick-View Modal is open (`POP`, `"Oooh, good pick!"`).

### Subway Platform Screen Gate Hero (`.d2-hero-gate`)
- Dark metallic top rail (`D2 · TOKYO SUBWAY · PLATFORM 02`, live red pulse dot, next-slide preview, `01 / 08` counter — no yellow hazard stripes).
- Recessed tunnel track (`z-index: 1`) **behind** translucent smoked-glass side gate wings (`<` / `>`) and frameless central digital ad banner (`z-index: 2`).
- Slide swap launches `subway-train-side.png` across the recessed track behind the banner while synchronized diagonal warm-white/crimson light beams sweep across the screen (`mix-blend-mode: screen`), swapping content mid-flash and emitting `d2:train-pass`.
- Missing backdrops automatically render a blurred-poster ambient fill + crisp tilted right-side poster (never an empty black box).

### Swipeable Netflix-Style Quick-View Modal (`#d2-quickview-backdrop`)
- Clicking any show/movie card opens the frosted-glass popup card with inline Season Tabs and scrollable Episodes (1-click instant playback).
- Captures the sibling card list into a **left/right swipeable show deck** with peeking adjacent card edges, floating `<` / `>` arrows, counter (`2 / 5`), pointer horizontal drag swipe, and keyboard `ArrowLeft` / `ArrowRight` / `Escape`.
- Preserves escape hatches: subtle `↗` full-page icon in modal header + subtle `i` episode-page icon on each episode row (`&p5ep=1`). Direct accidental navigation to a Jellyfin Episode page auto-redirects back to the parent Series page.

### Bottom `My Media` 3D Flipping Category Deck (`.d2-flip-deck`)
- Replaces Jellyfin's flat vector library tiles with live-artwork 3D flip cards (`perspective: 1100px`, `rotateY(180deg)`, `0.82s` spring curve).
- Single balanced 6-column row on desktop (`>= 1240px`), responsive auto-fit grid below.
- Front: live cover art, skewed crimson/white Roman numeral Arcana badge (`I`–`VI`), library name & real item count.
- Back: rotating featured show artwork, title, and `Browse →` CTA. Staggered auto-flip every `4.2s` (pauses on hover, open modal, or hidden tab).

## 5. Compatibility & Safety
- Preserves `html.transparentDocument` transparency for Windows Jellyfin Media Player MPV video playback.
- Mobile pill dock strictly `< 900px` with `120px` bottom clearance and hidden desktop overlap.
- Respects `prefers-reduced-motion: reduce`.
- Legacy `p5r-netflix-theme.css`, `p5r-netflix-hero.js`, and `README.md` remain completely untouched as backup.
