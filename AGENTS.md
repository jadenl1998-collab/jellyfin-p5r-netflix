# AGENTS.md — Jellyfin Playground (`DOUBLE2`)

- **Project**: Jellyfin Playground (Custom CSS & JS UI/UX layer for Jellyfin 12.4)
- **Last Updated**: 2026-12-22
- **Current Baseline**: Commit `97f80e2` on `main` (live-verified Desktop `1440×900` & Mobile `390×844`: `0` console errors, `0` failed requests, `0` Impeccable detector warnings)

## Live Persistent GitHub Pages URLs (Never Rename)
- CSS: `https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/d2-theme.css`
- JS: `https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/d2-app.js`
- Assets: `https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/assets/` (`d2-logo.png`, `tokyo-city-bg.jpg`, `subway-train-side.png`, `subway-station-bg.jpg`, `tarot-back.jpg`)

## Design Direction & Shipped Features
Dark comic-realistic Tokyo subway noir × modern frosted-glass streaming ergonomics (crimson `#DC1428` secondary, stark white text, zero flat vector clipart, zero blue/teal/cyan accents):
- **Dynamic Island top bar** (desktop): Home, Categories dropdown, Romaji/JP/English search (`Ctrl+K`/`/`), Wildcard Tarot Lucky draw, scroll-hide/scroll-up reveal, and drag-and-drop **8-scenario Morgana mascot** with SVG spy grappling-hook return (bottom dock mascot on mobile).
- **Subway Platform Screen Gate hero**: 60fps GPU-only passing express train (`subway-train-side.png`) with pre-feathered light wash flashes and `alignHeroTopGap()` runtime gap alignment.
- **Swipeable Quick-View deck**: `<= 12` relevant items, adjacent `i±1` preloading, full-sheet axis-locked swipe with hard-pull close guard, taller episode rows, railway scroll-boundary cushion, labeled `Series Page`/`Details` button, and device-aware keycap hints.
- **Streamlined At-a-Glance Detail Page**: native `#/details` routing (no `history.pushState`), automatic dark PNG logo inversion (`detectDarkLogo`), `Cast & Details ▾` progressive disclosure, inline horizontal episode strip, and full-width stacked mobile layout.
- **Tall portrait P5R Tarot `My Media` deck** (`tarot-back.jpg`, Chromium 83 safe 3D flip), redesigned Tokyo subway sidebar drawer, auto-hiding crimson scrollbars, crimson card play button + `EP PREVIEW` hover scrim, animated ransom-note section titles, minimal floating library filter bar, and non-interrupting in-video episode drawer.

## Hard Constraints & Compatibility Rules
- **Edit only** `d2-theme.css`, `d2-app.js`, and `assets/` on `main`.
- **NEVER edit or delete** legacy rollback files: `p5r-netflix-theme.css`, `p5r-netflix-hero.js`, `README.md`.
- **NEVER commit** local scratch/tool files (`.impeccable/`, `preview-*.html`) or private server IPs/credentials.
- **Cross-client compatibility (Jellyfin Desktop App Qt 5.15 / Chromium 83 + Android WebView):**
  - JS: strict ES2019 (`var`, zero `?.`, zero `??`). Always run `node --check d2-app.js` before pushing.
  - CSS: zero `inset:` shorthand, zero flex `gap` reliance, zero `aspect-ratio` reliance, zero blue/teal/cyan accents anywhere.
  - Preserve `html.transparentDocument` MPV video playback transparency.
  - Never call `window.history.pushState` over Jellyfin React Router `history.state`.
- **Deployment & Caching**: Pushing to `main` deploys to GitHub Pages in ~70s (`Cache-Control: max-age=600`). Desktop App needs `Ctrl+F5`/restart and Android App needs `Clear cache` to pick up fresh CSS immediately.
- **Cloud Sessions**: The live Jellyfin server is on a private network (unreachable from Cloud). Validate with `node --check d2-app.js`, static ES2019/CSS checks, and push to `main` for live verification on client apps.
