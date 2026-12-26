# kritish.dev

My personal site: one planet, where each stretch of ground is something I've made. Plain HTML, CSS and canvas, no build step.

Run it locally:

```bash
python3 -m http.server 8000
```

## Deploying

Cloudflare Workers Builds publishes `main` to [kritish.dev](https://kritish.dev) on every push. The settings are in `wrangler.jsonc`, and `.assetsignore` lists the files kept off the site.

## Adding a project

Copy an `<li>` in `index.html` and set:

- `data-label`: the short name carved into the rim (up to about 16 letters)
- `data-logo`: the logo shown in the core (square or circular, SVG if possible)
- `data-figure`: what stands on the ground, from `FIGURES` in `planet.js`

Edit the link destination, title, and short preview, then fill in the adjacent `<template>` with the technology stack and project details. The planet and project list use the same entries. Without JavaScript, the links open their destinations directly.

The ground is divided evenly between projects. Check that the curved labels still fit after adding one.

Opening a project turns the planet and zooms in on its plot. Each one has its own address based on `data-figure`, such as `/#circles`, so those names should be unique.

The printable résumé is in `resume.html`.

## Logos

`waymo.svg` is that app's own icon, `circles.svg` is the Circles logo on a dark backdrop, and `github.svg` is GitHub's mark. `cerberus.svg` is a vector adaptation of the Cerberus logo shared by the planet, preview, and project list. `reel-explainer.svg` is a custom portfolio illustration. Replace the files to update them.

## Credits

The look is inspired by the Earth level of *Deepak Chopra's Leela* (2011). All the scenery is drawn in code.

Fonts: [Comfortaa](https://fonts.google.com/specimen/Comfortaa) and [Jost](https://fonts.google.com/specimen/Jost), both under the SIL Open Font License (see `fonts/`).
