# Visual system and motion

This is a buildless HTML/CSS/JavaScript site. GitHub Pages serves the source
directly; no package installation or frontend build is needed.

## Shared components

- `assets/css/styles.css` holds the silver/cyan visual system, responsive gallery,
  open case-study chapters, navigation, buttons and native image dialog.
- `assets/js/main.js` progressively adds opening playback, navigation visibility,
  scroll reveals, pointer interactions and the image viewer. Content is visible
  by default. Every image-viewer link also opens the original without JavaScript.
- GSAP **3.15.0** and ScrollTrigger are vendored locally. Their upstream copyright
  headers, README, licence link and hashes are under `assets/vendor/gsap/`.
- Orbix remains the JTST display typeface; body text uses the system sans-serif
  stack. Font licensing remains under `assets/fonts/`.

## Project media

Thumbnails are real evidence, never illustrations. `python scripts/build-specimens.py`
(needs Pillow) rebuilds `assets/projects/specimens/` from photos, screenshots and
result plots. Plots are colour-inverted with hue kept so they sit on the dark page;
project pages keep the untouched originals.

The Oxford Physics library owns its content, data and `.oxford-library` layouts.
Changes to shared navigation and buttons should also be checked against that page.

## Home index and log

Below the hero the home page is one numbered index: each row shows its thumbnail
in the right column on hover or focus (inline on narrow screens). `/log/` is the
dated record; add new work there first. IBM Plex Mono (self-hosted, OFL) is used
for numbers, dates and labels only. Clicking the dark hero pulls nearby stars
towards the pointer for 1.4 s; it is intentionally unlabelled and off with reduced
motion.

## Opening

The home opening is an inline SVG traced from `assets/images/none.png`: every
contour (outer circle, inner frames, trident) is drawn with a stroke-dash
animation, and the original artwork (clipped to the traced shape) fills in on the
last stroke's `animationend`; each stage is chained by events, not timers. It fades and the solid white JTST wordmark appears on a pure-black starfield with drifting motes. The
whole opening takes about 1.6 s.

## Interactive explorers

`assets/js/lab.js` powers the `[data-lab]` widgets on the Muon g-2 page (hand-fit
of a toy wiggle spectrum with live χ²/ndf) and the compound-pendulum page (RK4
comparison of linear and quadratic drag). Widgets are `hidden` until the script
runs, animate only on request and respect reduced motion.

## Discovery

Top-level pages carry Open Graph/Twitter tags with `assets/images/og-card.jpg`.
Home and About include a schema.org `Person` block. `llms.txt`, `sitemap.xml`,
`robots.txt` and `404.html` live at the root; update `llms.txt` and the sitemap
when a project page is added.

## Checks

```powershell
python scripts/check-site.py
node --check assets/js/main.js
python -m http.server 8766 --bind 127.0.0.1
```

Check all pages at 1440, 1024, 390 and 320 pixels. Also verify no JavaScript,
reduced motion, missing GSAP/ScrollTrigger, opening replay and Escape, anchors and
history restoration, keyboard focus, image close/focus return, and native video
playback. The first home screen is one viewport. On it the page follows wheel and touch
input directly against a light elastic pull; the moment the displacement passes
the threshold, a damped spring seeded with the input velocity carries it to the
next page without waiting for the gesture to end (`initHeroSnap` in `main.js`). Below the hero,
scrolling is native. Reduced motion turns this off.

Ambient motion stops offscreen, in hidden tabs and with reduced motion. The footer
also has an ambient-motion toggle. The opening animation has an independent
watchdog, so animation-library failure cannot lock scrolling.
