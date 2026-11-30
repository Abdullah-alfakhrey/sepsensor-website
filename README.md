# SepSensor website

A single-page static site for SepSensor. GitHub Pages serves it from the repository root. The old page URLs (`technology.html`, `il6.html`, `why-now.html`, `progress.html`, `team.html`) redirect to the matching section.

To preview locally, run `python3 -m http.server 4173` from the repository root and open http://127.0.0.1:4173.

## Files

- `index.html`: all page content
- `styles.css`: design tokens and layout. It uses the self-hosted DM Sans typeface (licence in `assets/type`).
- `main.js`: navigation, scroll reveal and the interactive auto-calibration illustration
- `assets/img/`: logo variants, favicon, social card, and exterior concept renders taken from the product animation. Their grey backgrounds were lightened to match the page.

After changing the CSS or JS, bump the `?v=` query string on both links in `index.html` so returning visitors don't get a stale cached file.

## What must stay off this site

The calibration method is proprietary. Do not publish:

- the assay architecture or chemistry: antibody layers, labels, linkers, fluorophore pairs, or how the detection and calibration signals are combined
- internal reader or cartridge layouts: optics, exploded views, dimensioned drawings or fluidic maps
- raw experimental data, signal-processing or image-analysis pipelines
- pricing, bill of materials, margins or financial projections

The auto-calibration chart on the page is a labelled teaching simulation. It shows what auto-calibration does for the user. It contains no measured data and does not model the method.

GitHub Pages also serves files that nothing links to, and anything committed stays in the git history. Keep confidential material out of this repository entirely.
