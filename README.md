# Phantom Stream v4 — Netflix × Persona 5 Royal Theme for Jellyfin 10.11 / 12.x

A responsive, GitHub-hosted UI/UX revamp combining **Netflix & Crunchyroll streaming ergonomics** with **Persona 5 Royal graphic energy** for:
- **Windows Jellyfin Media Player** (ES2019-safe JS + QtWebEngine-safe standard CSS3)
- **Samsung S25 Ultra / official Android Jellyfin app** (normalized `#!/` & pathname routing, `.layout-mobile` paired styles, compact framed hero with swipe, 2×2 calling-card folder grid, horizontal episode strip)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## What's New in v4
- **Anton + Barlow Condensed + Inter** typography for razor-sharp P5R impact headers alongside clean readable body text and crisp Japanese / Traditional Chinese fallbacks.
- **Refined Dark-Glass Top Bar** matching Jellyfin 12's MUI `AppToolbar` — zero harsh red bottom border, crisp silver-white nav links, skewed crimson active pill, white toolbar icons, and a bespoke inline SVG **P5R Phantom Emblem** replacing the default Jellyfin triangle logo.
- **High-Contrast Text Everywhere** — eliminated resting red-on-black link/subtitle text and ensured Royal Gold watched checkmarks pop clearly.
- **Seamless Top-Aligned Hero Banner** — smooth Netflix fade straight into obsidian (no harsh red bottom line or corner slash), fixed logo slot so logos stay level across slides, and **automatic dark-logo detection** that applies a crisp white manga sticker outline to black-ink ClearLogos.
- **Netflix × Crunchyroll Above-the-Fold Show Detail Layout** — compact top hero & poster, clamped 3-line synopsis, frosted metadata pills, cinematic detail backdrop (even when the user `Backdrops` toggle is off), plus an inline **Season Tabs + 16:9 Horizontal Episode Strip** with Play-first clicks, progress bars, and `i` episode details button.

## Files in This Repository
- `p5r-netflix-theme.css` — Full v4 stylesheet (standard CSS3, no nesting/`:has()`/`color-mix()`).
- `p5r-netflix-hero.js` — Lightweight ES2019 script (Hero Banners, Phantom Emblem, MUI/drawer/`MY MEDIA` icons, dark-logo outline detector, Detail backdrop + inline Episodes Panel, Continue Watching highest-`SxxExx` deduplicator, and ASCII-only block-letter headings).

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
