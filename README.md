# Phantom Stream v6 — Modern Minimalist Streaming × Persona 5 Royal Theme

A sleek, responsive **Jellyfin 10.11 / 12.x** theme combining **2026 streaming minimalism** (rounded glass surfaces, crisp hierarchy, smooth cinema motion) with **selective Persona 5 Royal identity** (titles, icons, crimson accents, and kinetic transitions).

Compatible with:
- **Windows Jellyfin Media Player** (ES2019 JS + Qt 5.15 / Chromium 83–safe CSS3 — zero flex `gap` reliance, zero CSS nesting)
- **Official Jellyfin Android app** (compact rounded hero with swipe, arrows hidden on mobile, 2×2 frosted `MY MEDIA` tiles, horizontal episode strip)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## What's New in v6 ("Modern Minimalist Era")
- **Modern Rounded Aesthetic** — 80% sleek frosted-obsidian minimalism (`10px–14px` rounded cards, left-aligned typography, slim glowing progress bars, pill counters) × 20% P5R accents on headings, icons, and hover/transition motion.
- **Floating Frosted-Glass Header** — transparent over Hero & Detail artwork, smoothly shifting to frosted dark glass on scroll; minimal pill nav links with a glowing slanted crimson underline.
- **Top Logo + Bottom-Anchored Hero Banner** — badge & ClearLogo pinned top, standardized metadata + 1-line watch-state + 2-line synopsis + 3 uniform `44px` buttons anchored cleanly at the bottom (on both desktop and mobile).
- **Upgraded Dark-Kanji Logo Halo** — detects dark pixel ratio *and* upper-half dark kanji so mixed dark/bright ClearLogos stay sharp with a smooth luminous halo.
- **3 Distinct Hero Button Animations** — Play/Resume crimson sheen + sliding triangle, `More Info` glass shimmer + spinning SVG `ⓘ`, and Favorite heartbeat hover + click spring-pop burst.
- **Interactive P5R Comic Headings** — lighter, cleaner heading styling with staggered letter-wave lift, crimson underline sweep, and gliding chevron on hover.
- **Episodes-First Detail Page + Smart Seasons** — inline Episodes Strip mounts *above* Seasons, redundant `SEASONS` section & single-season tabs auto-hide when 0 or 1 season exists, secondary/edit controls stay compact, and Episode card clicks / direct links route straight to the parent Series page (hover-only `···` allows `?p5ep=1`).
- **60fps Crimson-Slash Page Transition** — fast diagonal light streak + subtle slide-fade reveal on route changes (respects `prefers-reduced-motion`).
- **Qt 5.15 / Chromium 83 Spacing Fix** — replaced flex `gap` with explicit child margins so Rating/Year and Hero/Detail buttons never collide on Windows Jellyfin Media Player.

## Files in This Repository
- `p5r-netflix-theme.css` — Full v6 stylesheet (standard CSS3, no nesting/`:has()`/`color-mix()`/`@layer`, no flex `gap` reliance).
- `p5r-netflix-hero.js` — Lightweight ES2019 enhancer script (Hero Banners, floating header, crimson-slash transition, dark-pixel logo detector, Episodes-first Detail layout, Episode→Series redirector, Continue Watching deduplicator, comic headings, and inline SVG icons).

## Permanent Setup URLs (Paste Once — Auto-Updates!)
### GitHub Pages *(Recommended — refreshes in ~1 min on push)*
- **CSS (`Dashboard → Branding → Custom CSS code`):**
  ```css
  @import url("https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/p5r-netflix-theme.css");
  ```
- **JS (`Dashboard → Plugins → Installed → JavaScript Injector → Add Script → Script URL`):**
  ```text
  https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/p5r-netflix-hero.js
  ```
  > **Android mobile tip:** Make sure **`Requires Authentication`** is **UNCHECKED** on this script entry so Android WebView loads it reliably.

### Fallback (jsDelivr `@main`)
- CSS: `@import url("https://cdn.jsdelivr.net/gh/jadenl1998-collab/jellyfin-p5r-netflix@main/p5r-netflix-theme.css");`
- JS: `https://cdn.jsdelivr.net/gh/jadenl1998-collab/jellyfin-p5r-netflix@main/p5r-netflix-hero.js`

## Prerequisite Plugins
1. **File Transformation** — `https://www.iamparadox.dev/jellyfin/plugins/manifest.json` (`IAmParadox27/jellyfin-plugin-file-transformation`)
2. **JavaScript Injector** — `https://raw.githubusercontent.com/n00bcodr/jellyfin-plugins/main/manifest.json` (`n00bcodr/Jellyfin-JavaScript-Injector`)
3. **Fanart** *(optional, recommended)* — Official Jellyfin Plugin Catalog (fetches transparent ClearLogos)

## Rollback (10 Seconds)
1. Clear `Dashboard → Branding → Custom CSS code` → **Save**.
2. Uncheck **Enabled** for `P5R Netflix UI` in `Dashboard → Plugins → JavaScript Injector` → **Save**.
3. Hard-refresh (`Ctrl + F5`) on PC or clear Android app cache (**Settings → Apps → Jellyfin → Storage → Clear cache**).
