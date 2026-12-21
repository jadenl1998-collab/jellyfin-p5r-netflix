# DOUBLE2 (D2) — Persistent Setup & Rollback Guide

This theme lives **alongside** your original `p5r-netflix-theme.css` and `p5r-netflix-hero.js` backup files using **versionless, persistent filenames** so future edits push straight to the same URLs — paste them into Jellyfin once and never change the links again.

## Files in Repo
- `d2-theme.css` — Full comic-realistic Tokyo noir × frosted-glass stylesheet
- `d2-app.js` — Dynamic Island + 8-scenario Morgana mascot, Subway Platform Gate train transition, Swipeable Quick-View Modal deck, 3D flipping `My Media` cards, Romaji search, and episode-page bypass
- `assets/` — `d2-logo.png`, `tokyo-city-bg.jpg`, `subway-train-side.png`
- `PRODUCT.md`, `DESIGN.md` — Product and design-system documentation

Your backup files (`p5r-netflix-theme.css`, `p5r-netflix-hero.js`, `README.md`) remain **100% untouched**.

---

## Persistent GitHub Pages URLs (Paste Once — Auto-Updates!)
- **CSS (`Dashboard → Branding → Custom CSS code`):**
  ```css
  @import url("https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/d2-theme.css");
  ```
- **JS (`Dashboard → Plugins → Installed → JavaScript Injector → Script URL`):**
  ```text
  https://jadenl1998-collab.github.io/jellyfin-p5r-netflix/d2-app.js
  ```
  - **Enabled:** Checked
  - **Requires Authentication:** Unchecked
  - **Load as module:** Unchecked

After saving both, hard-refresh (`Ctrl + F5`) in your browser or restart Jellyfin Desktop. (GitHub Pages refreshes in ~1 minute after every push.)

---

## 10-Second Rollback to Backup
1. In **Dashboard → Branding → Custom CSS code**, change `d2-theme.css` back to `p5r-netflix-theme.css` → **Save**.
2. In **Dashboard → Plugins → JavaScript Injector**, change `d2-app.js` back to `p5r-netflix-hero.js` → **Save**.
3. Hard-refresh (`Ctrl + F5`).
