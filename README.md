# Phantom Stream v3 — Netflix × Persona 5 Royal Theme for Jellyfin 10.11+

A responsive, GitHub-hosted UI/UX revamp combining **Netflix streaming ergonomics (60%)** with **Persona 5 Royal graphic energy (40%)** for:
- **Windows Jellyfin Media Player** (ES2019-safe JS + QtWebEngine-safe standard CSS3)
- **Samsung S25 Ultra / official Android Jellyfin app** (compact framed mobile hero, swipe controls, 2×2 calling-card folder grid)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## Files in This Repository
- `p5r-netflix-theme.css` — Full stylesheet covering:
  - **Bold Phan-Site crimson-and-black graphic canvas** with diagonal red slashes, concentric target rings, inline SVG comic stars, and halftone dots — plus hard-blocking `.backdropContainer` everywhere except Show/Movie Detail pages so show backdrops never bleed or crop on Home or Library rows.
  - **`MY MEDIA` P5R Calling-Card Tiles** (`.homeLibraryButton`) with diagonal crimson left slash, oversized custom SVG icons, angled labels, snappy red hover slam, aligned section heading, and a responsive 2×2 grid on mobile.
  - **Auto-rotating Hero Banner** (`.p5-hero`) — full widescreen desktop showcase and compact framed mobile card (8s rotation, hover-pause, horizontal touch swipe).
  - **Prominent `Continue Watching` Spotlight** while keeping regular browsing rows clean at rest with P5R comic pop on hover.
  - **Full Show & Movie Detail Page Revamp** — diagonal dark-to-crimson backdrop cut, comic episode list cards, Royal Gold ratings, angled action buttons, and P5R cast/character portrait frames.
  - **Video Player OSD & Skip Intro Styling** — crimson seek bar, comic chapter/hover bubbles, styled audio/subtitle/quality menus, angled `Skip Intro` / segment buttons, and calling-card `Up Next` overlay.
  - **Unified Small Elements** — carousel `< >` arrows, A–Z alphabet picker rail, search bar & suggestion chips, filter/sort bar, paging buttons, toasts, dialogs, custom dark-and-crimson scrollbars, loading spinners, and zero leftover blue/purple MUI colors.
  - **Phan-Site Concentric-Ring Login Screen** — target rings and diagonal red slashes behind a skewed black/white calling-card login box.
- `p5r-netflix-hero.js` — Lightweight ES2019 script that handles:
  - **Detail-Only Backdrop Guard** (`body.p5-allow-backdrop`) so Home and Library pages never suffer backdrop bleed while Detail pages display full show/movie backdrops.
  - **Home & Library Hero Banners (`Airing`, `Anime`, `Anime Movies`, `Shows`, etc.)** — mounts on the active visible tab; shows the **latest updated episode per series** in TV/anime libraries (`PLAY LATEST`, `SERIES`, `♡`) and newest movies in movie libraries.
  - **Continue Watching Highest-Unfinished Deduplicator** — parses `Sxx:Exx` / `Sxx Exx` so only the latest unfinished episode per show appears.
  - **P5R Cutout Block-Letter Titles** — applies angled ransom-note flair to ASCII-only UI section headings (including Detail sections) while keeping Japanese / Traditional Chinese anime titles crisp.
  - **Custom P5R SVG Library Icons** — replaces default icons for `Airing`, `Anime`, `Anime Movies`, `Shows`, `TV`, `Movies`, `Animation`, `Favorites`, `Collections`, and `Playlists` in the top tabs, side drawer, and `MY MEDIA` Calling-Card Tiles.

## Quick Setup URLs
- **CSS (`Dashboard → Branding → Custom CSS code`):**
  ```css
  @import url("https://cdn.jsdelivr.net/gh/jadenl1998-collab/jellyfin-p5r-netflix@main/p5r-netflix-theme.css");
  ```
- **JS (`Dashboard → Plugins → JavaScript Injector → Add Script → Script URL`):**
  ```text
  https://cdn.jsdelivr.net/gh/jadenl1998-collab/jellyfin-p5r-netflix@main/p5r-netflix-hero.js
  ```

## Prerequisite Plugins
1. **File Transformation** — `https://www.iamparadox.dev/jellyfin/plugins/manifest.json` (`IAmParadox27/jellyfin-plugin-file-transformation`)
2. **JavaScript Injector** — `https://raw.githubusercontent.com/n00bcodr/jellyfin-plugins/main/manifest.json` (`n00bcodr/Jellyfin-JavaScript-Injector`)
3. **Fanart** *(optional, recommended)* — Official Jellyfin Plugin Catalog (fetches transparent ClearLogos for hero banners)

## Rollback (10 Seconds)
1. Clear `Dashboard → Branding → Custom CSS code` → **Save**.
2. Uncheck **Enabled** for `P5R Netflix UI` in `Dashboard → Plugins → JavaScript Injector` → **Save**.
3. Hard-refresh (`Ctrl + F5`) on PC or reopen the Android app.
