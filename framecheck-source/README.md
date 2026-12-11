# Framecheck

A React release-review workbench. Compare a captured portfolio release or inspect two same-sized screenshots without uploading them. The viewer supports clipped split, before/after, a difference mask with navigable change regions, linked scrolling, side-by-side, zoom, focus mode, animated comparison, local PNG export, device and theme presets, and deep links for the built-in captures.

## Run locally

Copy the tracked production captures into the public directory if you're rebuilding from this repository:

```sh
mkdir -p public/captures
cp ../framecheck/captures/*.webp public/captures/
cp ../framecheck/mark.svg public/mark.svg
npm ci
npm test
npm run dev
npm run build
```

The Vite build emits self-contained static assets for a subdirectory. Screenshots from local uploads are processed in the tab and are never included in the hash or saved to a server. Local files must share dimensions; the comparator bounds the total image size.

## Captures

Sources: this portfolio's public Git revisions, not reconstructed mockups. Chromium rendered each side at 1280 × 790 and 390 × 844, with Light/Dark set independently. Homepage captures begin at the project section, while Profile starts at the top. Remote images in the old homepage were served from byte-matched copies in the historical portfolio snapshot. Other external resources were excluded for reproducibility. The phone preset describes viewport size, not hardware. The difference mask flags per-pixel RGB movement above 22/255, not semantic defects. Change regions group adjacent changed tiles. The studio never labels a pixel change a bug automatically.

To regenerate, install Python Pillow and Playwright, export revisions `f729f1d`, `346756d` and `8e4d47e` to directories named `<prefix><short sha>`, then run:

```sh
python tools/capture.py --chromium /path/to/chromium --refs-prefix /path/to/export-
python tools/annotate.py
```

This first release has no hosted browser capture service, cloud storage or desktop installers.
