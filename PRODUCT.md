# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Primary user: Jaden (`jadenl998`), viewing his personal Synology DS920+ Jellyfin 12.4 media server (`DOUBLE2`, `http://100.76.203.76:8096`).
- Primary scene: Evening/late-night watching on PC (Jellyfin Desktop / Web browser over LAN or Tailscale), with responsive mobile web support as secondary.
- Job: Quickly resume airing anime, browse and filter a curated Japanese/English library (42 movies, 139 series, 2,805 episodes), jump straight to seasons and episodes without navigating useless intermediate episode pages, and discover something new via search or Lucky randomizer.

## Product Purpose

Deliver a cohesive, lively, comic-realistic Tokyo noir UI & UX layer on top of Jellyfin 12.4 using standalone CSS and JS injected through Jellyfin Branding Custom CSS and JavaScript Injector — blending modern frosted-glass streaming ergonomics with authentic Persona 5 Royal visual energy.

## Positioning

Unlike generic flat Jellyfin skins or cartoonish vector P5 themes, DOUBLE2 combines dark comic-realistic Tokyo atmosphere, a Dynamic Island top navigation/search bar with an 8-scenario interactive mascot, a subway platform-gate hero with passing train light flashes, a Netflix-style swipeable quick-view show deck that bypasses redundant episode pages, and lively 3D-flipping category cards.

## Operating Context

- Server: Synology DS920+ (`DOUBLE2`), Jellyfin Server & Web `12.4`.
- Active plugins: `File Transformation 3.0.3.0`, `JavaScript Injector 4.2.0.0` (external URLs enabled), `TMDb`, `OMDb`, `Studio Images`.
- Libraries: `Airing`, `Anime`, `Anime Movies` (Japanese metadata + `.zh-TW` / `.zh-CN` subtitles + `BD` version suffix); `Movies`, `Shows`, `TV` (English metadata).
- Delivery: Files hosted on GitHub Pages (`jadenl1998-collab/jellyfin-p5r-netflix`) and loaded via Dashboard Branding Custom CSS + JavaScript Injector.
- Existing `p5r-netflix-theme.css` and `p5r-netflix-hero.js` remain strictly untouched as rollback backups.

## Capabilities and Constraints

- Must preserve full Jellyfin 12.4 compatibility (SPA hash navigation, `window.ApiClient`, native playback bridge, `html.transparentDocument` MPV transparency for Jellyfin Desktop/Media Player, Dashboard/Admin routes left clean and usable).
- Must eliminate redundant navigation into the native Episode detail page by default while keeping a subtle icon inside the Series page and Quick-View modal for occasional manual access.
- Must work across Home, Library Browse, Series Detail, Search, Video Player OSD, and Login screen.
- Must respect `prefers-reduced-motion` and keep zero console errors or overlapping bottom bars at desktop widths.

## Brand Commitments

- Name/monogram: `DOUBLE2` / `D2`, styled inside a Kasumi-inspired skewed comic frame integrating a Jellyfin prism silhouette (high-contrast black/white ink + crimson fill + halftone shading).
- Visual direction: Comic-realistic Tokyo night city noir (not flat cartoonish vector clipart). Dark obsidian/charcoal primary surfaces, crimson red secondary accent, stark comic-ink white text.
- Preserved signature details from v9: Persona-style messy ransom-note section titles, snappy card hover animations, walking cat mascot on the top search capsule, Romaji search engine, Lucky randomizer, and in-video episode switcher drawer.
- Hard interactive requirements:
  1. Top Dynamic Island search capsule flanked by navigation controls and topped by a mascot with 8 distinct interactive scenarios.
  2. Hero banner framed as a subway platform safety gate with a digital ad screen; a realistic passing train crosses from behind the gate with flashing lights as the banner switches.
  3. Homepage/library cards open a Netflix-style Quick-View popup with inline season tabs and scrollable episodes, swipeable left/right across adjacent shows without closing the modal.
  4. Bottom `My Media` category cards built with live artwork and lively staggered 3D card flips every few seconds.

## Evidence on Hand

- Existing production repo cloned from `https://github.com/jadenl1998-collab/jellyfin-p5r-netflix.git` (`p5r-netflix-theme.css`, `p5r-netflix-hero.js`, `README.md`) kept untouched as backup.
- Live Jellyfin 12.4 server verified reachable at `http://100.76.203.76:8096`.
- Four user-uploaded mood-board references guiding the comic-realistic Tokyo noir aesthetic, Dynamic Island frosted-glass streaming layout, mascot & ransom titles, and Kasumi-style comic frame logo.

## Product Principles

1. **Zero wasted clicks:** One click on any show opens the swipeable Quick-View deck; one click on any episode starts playback immediately.
2. **Atmosphere without clutter:** Dark inked Tokyo city and frosted glass keep the interface sleek and legible while anime artwork supplies the vibrant color.
3. **Living craft, not vector stickers:** Bespoke raster ink/halftone art, synchronized train-pass light flashes, 3D flip cards, and an 8-state mascot make the platform feel alive without hurting usability.
4. **Safe, reversible deployment:** All DOUBLE2 files ship under persistent versionless filenames (`d2-theme.css`, `d2-app.js`, `assets/`) so future edits update automatically while `p5r-netflix-*` remains untouched as backup.
