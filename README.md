# Relativity — A Matter of Time

[Live demo](https://relativity-experience.vercel.app) · [Source on GitHub](https://github.com/abhyuday475150792-beep/relativity-experience)

A dependency-free interactive website with four connected relativity experiments and a final speed-of-light challenge. All chapters use the same cancellation-resistant physics engine.

## Open the downloaded experience

Extract the ZIP and double-click `START_HERE.html`. This self-contained version works offline, with no installation or server. The `dist/` folder contains the modular version for deployment. Both versions have identical functionality.

## Run locally

Use Node.js 20 or newer:

```sh
npm run dev
```

Open http://127.0.0.1:4173. Serve via HTTP: JavaScript modules do not load reliably by double-clicking index.html.

## Deploy on Vercel or another static host

Choose the **Other** framework preset. Leave the build command empty and set the output directory to **dist**. No installation, API keys, backend, or build step is needed. The `.openai` directory is metadata for the accompanying hosted Site and can be omitted from a separate Vercel deployment.

## Check the calculations

```sh
npm test
```

The physics tests cover known Lorentz factors, tiny daily travel deficits, integrated speed changes, circular orbital inverses, the massive velocity boundary, and a separate massless null-path segment.

## Model

- All clocks use the named ideal laboratory reference frame.
- Changing velocity changes future proper-time accumulation, not the clock history.
- The clock deficit is accumulated independently with compensated summation to retain ordinary-speed differences.
- Circular orbital speed controls select a corresponding altitude. Artificial velocity mode is a straight flyby, not an arbitrary circular orbit.
- Gravity shapes the Newtonian circular orbit but gravitational clock effects and Earth rotation are intentionally excluded.
- Massive speed is capped at `c * (1 - 1e-8)`. Exactly c is reserved for the separate fictional massless model.
- The massless transformation is educational fiction. A null path has zero proper time and no rest frame; no Lorentz factor or subjective clock is assigned to light.
- Only the active experiment runs. Switching chapters preserves and freezes each other experiment. Background tabs pause accumulation. Scene tracks repeat at their stated boundaries.
- Fonts use Google Fonts with local fallbacks. All scene artwork is generated locally using Canvas.

Source files: `dist/index.html`, `dist/style.css`, `dist/app.mjs`, and `dist/physics.mjs`.

Rebuild the standalone file after editing source using `npm run standalone`.
