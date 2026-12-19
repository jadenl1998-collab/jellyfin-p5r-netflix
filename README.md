# Phantom Stream v5 — Netflix × Persona 5 Royal Theme for Jellyfin 10.11 / 12.x

A responsive, GitHub-hosted UI/UX revamp combining **Netflix & Crunchyroll streaming ergonomics** with **Persona 5 Royal graphic energy** for:
- **Windows Jellyfin Media Player** (ES2019-safe JS + QtWebEngine-safe standard CSS3)
- **Samsung S25 Ultra / official Android Jellyfin app** (normalized `#!/` & pathname routing, `.layout-mobile` paired styles, compact framed hero with swipe, 2×2 calling-card folder grid, horizontal episode strip)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## What's New in v5
- **Jellyfin × P5R Hybrid Emblem** — preserves Jellyfin's recognizable rounded triangle + teardrop silhouette fused with P5R crimson/black/white cutout styling and sparkle accent.
- **Pixel-Locked 6-Slot Hero Banner** — standardized vertical slots (`Badge` → `Anime Logo` → `Rating & Meta` → `1-Line Episode / Status` → `2-Line Description` → `Buttons`) so action buttons stay at the exact same position on every slide, even when fields are missing.
- **Smart Watch-State Placeholders** — Hero slides automatically display `RESUME`, `WATCH AGAIN`, `LATEST`, or `NOT YET WATCHED · Start from Episode 1` (plus `★ NEW` / `★ FEATURED` fallback badges when ratings are missing).
- **Show Detail Page Redesign** — real inline ClearLogo in the title slot (no longer colliding behind action buttons), generous margins, collapsible **`+ Show Details & Tags ▾`** drawer, and above-the-fold Season Tabs + 16:9 Episodes Strip with **`NEXT UP`** highlight.
- **Library A–Z Rail & Menu Polish** — added right-side clearance on `#p5-hero-lib` so the A–Z jump bar never overlaps hero arrows or dots, spaced out library toolbar buttons (`PLAY ALL` / `Shuffle`), and refined toasts, dialogs, and context menus into sleek obsidian cards with a subtle left crimson bar.
- **Retained from v4** — Anton + Barlow Condensed + Inter typography, refined dark-glass Jellyfin 12 top bar, high-contrast links/subtitles, automatic dark-logo white sticker outlines, and calling-card `MY MEDIA` tiles.

## Files in This Repository
- `p5r-netflix-theme.css` — Full v5 stylesheet (standard CSS3, no nesting/`:has()`/`color-mix()`/`@layer`).
- `p5r-netflix-hero.js` — Lightweight ES2019 script (6-slot Hero Banners with smart watch-state 1-liners, Jellyfin × P5R emblem, MUI/drawer/`MY MEDIA` icons, dark-logo outline detector, Detail inline ClearLogo + expandable details + Next Up Episodes Strip, Continue Watching highest-`SxxExx` deduplicator, and ASCII-only block-letter headings).

## Quick Setup URLs
Pin to a specific commit SHA for immutable loading and zero `@main` CDN cache delay (or use `@main` below):
- **CSS (`Dashboard → Branding → Custom CSS code`):**
  ```css
  @import url("https://cdn.jsdelivr.net/gh/jadenl1998-collab/jellyfin-p5r-netflix@main/p5r-netflix-theme.css");
  ```
- **JS (`Dashboard → Plugins → Installed → JavaScript Injector → Add Script → Script URL`):**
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
3. Hard-refresh (`Ctrl + F5`) on PC or clear the Android app cache (**Settings → Apps → Jellyfin → Storage → Clear cache**).
