# Phantom Stream v7 — Netflix × Persona 5 Royal Theme for Jellyfin

A sleek, responsive **Jellyfin 10.11 / 12.x** theme combining **modern Netflix-style streaming UX** (rounded containers, Quick-View popups, frosted dark glass, smooth motion) with **classic Persona 5 Royal identity** (sharp ransom cutout titles, Tarot card emblem & `MY MEDIA` deck, faceted diamond-heart icons, and crimson accents).

Compatible with:
- **Windows Jellyfin Media Player** (ES2019 JS + Qt 5.15 / Chromium 83–safe CSS3 — zero flex `gap` reliance, zero CSS nesting, full MPV `html.transparentDocument` video transparency)
- **Official Jellyfin Android app** (compact rounded hero with swipe, bottom navigation bar, Arcana Tarot `MY MEDIA` grid, mobile bottom-sheet Quick-View modal)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## What's New in v7

### Critical Playback & UI Fixes
- **MPV Black-Screen Fix (Windows JMP):** Scoped obsidian backgrounds away from `html.transparentDocument` and cleared `.backgroundContainer-transparent` / overlays during playback so video renders cleanly underneath QtWebEngine instead of behind a black screen.
- **Native Episode Playback Bridge:** Replaced direct `window.playbackManager` calls (not exposed in Jellyfin 12) with a hidden `.itemAction` click bridge inside `.itemsContainer`, triggering Jellyfin's real `itemShortcuts.onClick` → MPV playback instead of bouncing back to the Series page.
- **Clean 3-Button Detail Bar:** Scoped `.detailButton:not(.hide)` so Jellyfin's hidden utility buttons never get forced visible; hides minor tools (`Replay`, `Trailer`, `Shuffle`, `Instant Mix`, `Download`, `Split Versions`, `Delete`, etc.) while keeping essential actions clean and prominent.
- **Mouse-Scroll & Hover-Clip Fixes:** Removed `scroll-snap-type` / `scroll-snap-align` from horizontal episode strips to stop wheel-scroll glitching, added scroller edge padding, and refined hover lift so left-edge cards never clip.
- **High-Contrast Frosted Header:** Switched the top header to dark frosted glass (`rgba(9, 9, 14, 0.94)` with backdrop blur) and a deeper top vignette so text stays readable over bright artwork without harsh borders.

### New Design & UX Features
- **Netflix-Style Quick-View Popup Modal:** Clicking cards (or Hero `More Info`) opens a centered popup (mobile bottom sheet) with backdrop artwork, ClearLogo + dark-kanji halo, left Season poster (swapping smoothly by season), metadata, `[Play / Resume]`, faceted Favorite button, `Open Page ↗`, unified `Show more ▾`, and a vertical top-to-bottom episode list for instant playback.
- **Tarot Card Jellyfin Emblem & `MY MEDIA` Arcana Deck:** Reimagined the brand logo as a Jellyfin × P5R Tarot card emblem with antique gold border and sparkle, and transformed `MY MEDIA` library tiles into vertical Arcana Tarot cards with Roman numerals (`I`, `II`, …), inner filigree, and foil hover sheen.
- **Sharp Classic P5R Ransom Cutout Titles + Rounded Containers:** Restored sharp-cornered P5R cutout titles with staggered letter-wave hover animation, underline sweep, and chevron glide, while keeping cards, thumbnails, modals, and buttons smoothly rounded.
- **Unified Faceted P5R Icons:** Swapped Jellyfin's round heart icons inside detail pages and cards for matching faceted P5R diamond-heart SVGs alongside angled Play and diamond Info icons.
- **Episodes-First Detail Page:** Mounts the inline Episode Strip directly below primary info (above/replacing duplicate `SEASONS` and `#listChildrenCollapsible`), with left Season poster swap, a single unified `Show more ▾` toggle, and compact inline Cast & Crew (top 3 visible, expandable rest).
- **Featured Continue Watching Lead Card + Smart Pills:** Enlarges the active `Continue Watching` lead card and adds context pills (`NEW EP`, `RESUME`, `START`, `NEXT`) strictly on `Continue Watching` and `Next Up` — leaving series-focused grids clean.
- **Mobile Bottom Navigation Bar:** Adds a fixed 5-tab navigation bar (`Home`, `Airing`, `Anime`, `Movies`, `Search`) on mobile viewports, automatically hidden on login and video playback screens.

## Files in This Repository
- `p5r-netflix-theme.css` — Full v7 stylesheet (standard CSS3, no nesting/`:has()`/`color-mix()`/`@layer`, no flex `gap` reliance, no `scroll-snap-type`, full `html.transparentDocument` transparency).
- `p5r-netflix-hero.js` — Lightweight ES2019 enhancer script (native playback bridge, Quick-View modal, Tarot emblem & `MY MEDIA` deck, faceted icons, Episodes-first Detail layout, unified `Show more` + compact Cast, CW lead & status pills, header scroll watcher, and mobile bottom nav).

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
