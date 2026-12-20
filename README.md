# Phantom Stream v9 — Modern Cinema × Persona 5 Royal Theme for Jellyfin

A sleek, responsive **Jellyfin 10.11 / 12.x** theme combining **modern streaming minimalism** (non-overlapping collapsible desktop rail, body-mounted centered pill Romaji search with Dynamic Island cat mascot, subway train-gate digital ads hero, floating mobile pill dock, auto-hiding scrollbars) with **Persona 5 Royal identity** (Royal `JD2` emblem, sharp ransom cutout titles, faceted diamond-heart icons, passing express train transitions, wildcard booster pack reveal, and crimson-gold accents).

Compatible with:
- **Windows Jellyfin Media Player** (ES2019 JS + Qt 5.15 / Chromium 83–safe CSS3 — zero flex `gap` reliance, zero CSS nesting, full MPV `html.transparentDocument` video transparency)
- **Official Jellyfin Android app** (floating 4-tab pill dock, Category picker sheet with Lucky tile, full-screen Romaji search overlay with recommendations & recent chips, hardware Back closes popups, styled MUI drawer & filter popovers, long-press suppressed; switch **Client Settings → Video player type → Web player** to use the custom in-video Episodes drawer)
- **Desktop Web browsers** (Chrome, Edge, Firefox)

## What's New in v9

### Fixes & Core Desktop Shell
- **Non-Overlapping Left Sidebar Rail:** Offsets `<main>` directly (with a legacy `.mainAnimatedPages` fallback) and tracks header height dynamically (`--p5-header-bottom`) so the rail sits cleanly beside content and never overlaps home rows or library pages. Added floating hover tooltips when collapsed.
- **Restored User Profile Avatar / Settings Menu:** Narrowed desktop topbar hiding selectors so the user avatar menu button (`aria-controls="app-user-menu"`) stays protected and visible at all times.
- **Royal `JD2` Emblem:** Replaces the previous brand wordmark with a P5R-inspired inline SVG `JD2` emblem featuring white ink-outlined interlocking `JD`, a striped 3D metallic-gold `2`, subtle crimson ribbon slash, and unique gradient IDs per SVG instance.
- **Bulletproof Pill Search + Dynamic Island Mascot:** Mounts `#p5-topbar-center` directly onto `document.body` so hidden legacy headers never swallow it, with `Ctrl+K` / `/` focus shortcuts, `ArrowUp`/`ArrowDown` + `Enter` dropdown navigation, and a walking pixel-art phantom cat mascot patrolling the top rim of the search pill.

### Search, Recommendations & Wildcard Pack Reveal
- **Search Recommendations & Recent Searches:** Displays personalized recommendations (`All`, `Unwatched`, `Series`, `Movies` filters + `Shuffle` + `Lucky`) inside `#searchPage`, the desktop pill dropdown, and the mobile search overlay, plus recent search chips saved in `localStorage`. Default Jellyfin results can be collapsed/expanded beneath `ROMAJI MATCHES`.
- **"I Feel Lucky" Booster Pack Reveal:** Preloads metadata, backdrop, poster, logo, and first-season episode rows behind a holographic crimson-and-gold wildcard pack tearing animation so picks pop out completely loaded. Includes `All` / `Anime` / `Movies` filters beside **Roll Again**.

### Train-Gate Hero, Previews & Playback
- **Subway Train-Gate Digital Ads Hero:** Frames featured picks inside station header/footer rails flanked by tinted platform screen doors with a `NEXT →` indicator and counter. Changing slides sweeps an animated multi-car express train across the screen while swapping cleanly mid-pass.
- **Clickable Banner & Dual Anime Preview:** Clicking the hero banner opens the Quick-View popup. Hovering displays a compact episode HUD and cycles a zero-CPU storyboard reel (episode thumb + chapter frames); clicking **`Live Clip`** starts an opt-in muted preview clip with strict teardown on leave/stop.
- **Mobile In-Video Episode Switcher & Card Polish:** Adds a mobile-visible `Episodes` pill button in the player header, watched checkmarks & progress bars in drawer rows, a landscape right-side drawer layout, a `1100ms` Session Play API switch fallback, true big-episode-above-show-subtitle ordering with 1-line ellipsis on Continue Watching/Next Up, and a `250ms` mini route loader threshold.

## What Was Already in v8
- Romaji Search Engine (folder Romaji + Hiragana/Katakana to Hepburn Romaji, zero Pinyin)
- Universal Quick-View Popup Modal for all `Series`, `Movie`, `Episode`, and `Season` cards
- Hardware Back-button / Escape overlay stack
- Uniform Continue Watching & Next Up cards with hover episode preview, icon pills, and pixel mascot
- Non-clickable `Next Up` & `Continue Watching` headings, Tarot `MY MEDIA` deck, distinct `Shows` vs `TV` icons, unified faceted hearts, and auto-hiding slim crimson scrollbars

## Files in This Repository
- `p5r-netflix-theme.css` — Full v9 stylesheet (standard CSS3, Qt 5.15 / Chromium 83–safe, no nesting/`:has()`/`color-mix()`/`@layer`, no flex `gap` reliance, no `scroll-snap-type`, full `html.transparentDocument` transparency).
- `p5r-netflix-hero.js` — Lightweight ES2019 enhancer script (non-overlapping rail + tooltips, Royal `JD2` SVG, body-mounted Dynamic Island search + mascot, Romaji search & recommendations, Lucky booster pack reveal, Train-Gate Hero & previews, universal Quick-View modal, in-video episode switcher for PC & mobile Web player, and mobile pill dock).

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
