# Phantom Stream v8 — Modern Cinema × Persona 5 Royal Theme for Jellyfin

A sleek, responsive **Jellyfin 10.11 / 12.x** theme combining **modern streaming minimalism** (persistent desktop rail, centered pill Romaji search, solo framed billboard, floating mobile pill dock, auto-hiding scrollbars) with **Persona 5 Royal identity** (sharp ransom cutout titles, slanted Play wordmark, faceted diamond-heart icons, diagonal slash wipes, and crimson accents).

Compatible with:
- **Windows Jellyfin Media Player** (ES2019 JS + Qt 5.15 / Chromium 83–safe CSS3 — zero flex `gap` reliance, zero CSS nesting, full MPV `html.transparentDocument` video transparency)
- **Official Jellyfin Android app** (floating 4-tab pill dock, Category picker sheet, full-screen Romaji search overlay, hardware Back closes popups, styled MUI drawer & filter popovers, long-press suppressed)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## What's New in v8

### Desktop Shell, Search & Discovery
- **Collapsible Left Sidebar Rail & Seamless Top Bar:** Moves library navigation into a persistent rounded left rail (`Home`, `Favorites`, and all libraries with a collapse toggle remembered in `localStorage`) so the top bar stays clean and blends beneath the native window frame.
- **Romaji Search Engine (Zero Pinyin):** Adds a centered **Pill Search Bar** (plus mobile overlay and a `ROMAJI MATCHES` row on `#searchPage`) that indexes your folder-level Romaji titles and converts Hiragana/Katakana to Hepburn Romaji directly in the browser.
- **"I Feel Lucky" Wildcard Button:** Picks a random unwatched series or movie and opens it straight in the Quick-View popup (with a **Roll Again** button) without navigating away from your current page.
- **Minimal P5R Video-Server Wordmark:** Replaces the default Jellyfin teardrop with a compact slanted crimson Play emblem and uppercase wordmark dynamically styled from your server name (splitting any trailing digits into a tilted P5R tile).

### Billboard, Playback & Popup UX
- **Solo Framed Cinema Billboard + Hover-Only Arrows:** Frames the Hero carousel as a rounded cinema billboard with a quick diagonal P5R slide wipe; prev/next arrows remain hidden until hover.
- **Universal Quick-View Popup Modal:** Capture-phase interceptor ensures **every** `Series`, `Movie`, `Episode`, or `Season` card opens the Quick-View popup (leaving only small Play/Favorite/Watched/Menu overlay buttons independent).
- **In-Video Episode Switcher Drawer:** Adds an Episodes icon button to the video OSD that slides open a translucent episode/season drawer **without pausing playback**, backed by Jellyfin's Session Play API when switching episodes mid-stream.
- **Hardware Back-Button Support:** Closing popups, Category sheets, mobile Search, or the in-video Episode Drawer works cleanly with Esc and the Android Back button without leaving the current page.
- **Snappier Transitions & Mini Loader:** Tightens the diagonal blade page wipe to ~220ms with an optional spinning P5R star loader only when routes take over 140ms.

### Continue Watching, Icons & Mobile Overhaul
- **Uniform Continue Watching & Next Up Cards:** Removed lead-card enlargement so every card aligns uniformly, flipped card labels so **episode info is big and bright** while show names sit underneath, and eliminated right-edge hover clipping by zooming images inside their rounded frame.
- **Interactive Hover Episode Preview, Icon Pills & Pixel Mascot:** Hovering Continue Watching or Next Up cards smoothly crossfades to the actual episode scene thumbnail; status pills now include mini SVG icons (`NEW EP`, `RESUME`, `START`, `NEXT`); and an animated inline pixel-art phantom cat mascot bounces beside `CONTINUE WATCHING`.
- **Non-Clickable `Next Up` & `Continue Watching` Headings:** Removes hover/chevron links so headings stay cleanly informational.
- **Distinct `Shows` vs `TV` Icons & Unified Faceted Hearts:** Gives animated `Shows` a custom portal-burst icon (distinct from `TV`), and standardizes favorite hearts across Detail pages, legacy cards, React hover menus, and the video OSD.
- **Mobile Floating Pill Dock & Theme Polish:** Replaces the bottom bar with a floating 4-tab pill dock (`Home`, `Search`, `Favorites`, `Category` opening a 2-column library sheet), restyles Jellyfin 12's MUI side drawer and filter popovers, removes yellow focus outlines, blocks mobile long-press callouts/multi-select bars, and hides minimal slim P5R scrollbars until actively scrolled or hovered.

## Files in This Repository
- `p5r-netflix-theme.css` — Full v8 stylesheet (standard CSS3, no nesting/`:has()`/`color-mix()`/`@layer`, no flex `gap` reliance, no `scroll-snap-type`, full `html.transparentDocument` transparency).
- `p5r-netflix-hero.js` — Lightweight ES2019 enhancer script (desktop rail, Romaji search engine, I Feel Lucky, minimal brand wordmark, universal Quick-View modal + Back stack, in-video episode switcher, hover previews, pixel mascot, icon pills, mobile pill dock & Category sheet).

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
