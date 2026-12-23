# Framecheck

[Open Framecheck](https://jnstbr.com/framecheck/) · [Portfolio](../README.md)

A React release-review workbench. Compare a captured portfolio release or inspect two screenshots without uploading them. The viewer supports clipped split, before/after, a difference mask with navigable change regions, linked scrolling, side-by-side, zoom, focus mode, animated comparison, local PNG export, device and theme presets, and deep links for the built-in captures.

## Run locally

From `framecheck-source/`, use Node.js 22.12+ (or a supported newer LTS). Copy in the versioned demo captures and icon before rebuilding:

```sh
mkdir -p public/captures
cp ../framecheck/captures/*.webp public/captures/
cp ../framecheck/mark.svg public/mark.svg
npm ci
npm test
npm run dev
```

Open the local URL printed by Vite. Run `npm run build` separately to generate the static bundle in `dist/`; the deployed copy is in [`../framecheck/`](../framecheck/). To review an original release instead of testing a local build, use the public app above. Screenshots from local uploads are processed in the tab and are never included in the hash or saved to a server. The comparator bounds the total image size.

## Compare your own screenshots

Select **Compare your screenshots** next to the workspace title. Choose or drop a **Before** and an **After** image (PNG, JPEG or WebP). Each file can be up to 20 MiB, 12,000 px per edge and 48 megapixels. Larger originals are automatically reduced for analysis to at most 5,000 px per edge and 8 megapixels, without replacing the input file. The comparison is computed in the tab; there is no upload or sign-in. Equal dimensions within the analysis budget retain exact pixel comparison. For different sizes, the common canvas uses the smaller width and height, and each original is centered and scaled down only as needed. Aspect ratio is maintained to the nearest pixel without cropping or stretching, and only the overlapping content is scored. This is center alignment, not automatic feature matching. Original and normalized dimensions are shown in the viewer and exports.

The viewer begins at **Fit**, showing the whole image at its aspect ratio. Use **+** and **−** to zoom and pan inside the viewer, or select **Fit** to see the entire image again. Focus mode fits to the expanded viewport.

## Captures

Sources: this portfolio's public Git revisions, not reconstructed mockups. Chromium rendered each side at 1280 × 790 and 390 × 844, with Light/Dark set independently. Homepage captures begin at the project section, while Profile starts at the top. Remote images in the old homepage were served from byte-matched copies in the historical portfolio snapshot. Other external resources were excluded for reproducibility. The phone preset describes viewport size, not hardware. The difference mask flags per-pixel RGB movement above 22/255, not semantic defects. Change regions group adjacent changed tiles. The studio never labels a pixel change a bug automatically.

To regenerate, install Python Pillow and Playwright, export revisions `f729f1d`, `346756d` and `8e4d47e` to directories named `<prefix><short sha>`, then run:

```sh
python tools/capture.py --chromium /path/to/chromium --refs-prefix /path/to/export-
python tools/annotate.py
```

The production build includes a small audience-measurement script referenced from the portfolio root (`/site-analytics.js`). It reports only the fixed Framecheck view name, a coarse device class, and a coarse source category; no screenshot, image metadata, saved review, file name, URL or tracking identifier is reported. DNT/GPC opts out. Local development is excluded. The build post-step adds the common disclosure and script to the generated HTML, without bundling or changing React code. Use the same portfolio-root script and CSS when publishing a new build.

The public version is a browser app. It does not host browser capture jobs, sync reviews across devices, or offer a desktop installer.

In **Diff**, drag **Reveal changes** to wipe between the new screenshot and the pixel mask. Use the arrow keys to adjust, Home to show only After, or End to show the full mask. The wipe only changes what you see; review metrics and exports still cover the whole comparison.

## Region review

Open a detected region to highlight it, classify it as Open, Approved or Needs follow-up, and write a note. Filter by status and export all regions and notes as a structured JSON review (PNG comparison export is separate). Notes are saved only in browser storage, keyed to the exact ordered image pair and, for demos, the selected release/device/theme. Re-import the same two local files to reopen their notes. No images are saved to browser storage. Clear the browser's site data to remove local reviews. Exported JSON intentionally includes the notes, screenshot file names (for local comparisons), relative region bounds, and file fingerprints for matching the review to the original pair; it never includes screenshot pixels.
