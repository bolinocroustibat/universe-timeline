# The Timeline of the Universe

An interactive web application for exploring and visualizing the complete history of the universe from the Big Bang to present day through a zoomable timeline interface.

**👉 [universe-timeline.adriencarpentier.com](https://universe-timeline.adriencarpentier.com)**

## 📦 Tech stack

- [Bun](https://bun.sh) - package manager and production runtime
- [Svelte 5](https://svelte.dev) + [SvelteKit](https://kit.svelte.dev) - frontend
- [TypeScript](https://www.typescriptlang.org) - programming language
- [Vite](https://vite.dev) - build tool
- [Tailwind CSS](https://tailwindcss.com) - styling
- [Sentry](https://sentry.io) - error tracking
- [Biome](https://biomejs.dev) - linting and formatting

## 🔧 Environment Variables

Copy [`.env.example`](.env.example) to `.env` and adjust values as needed.

## 🚀 Developing

Install the dependencies with `bun install`, copy `.env.example` to `.env`, then start a development server on [http://localhost:5173](http://localhost:5173):

```bash
bun run dev

# or start the server and open the app in a new browser tab
bun run dev --open
```

The URL follows the view, so any position can be shared: `?at=<centre year>&zoom=<level>`, plus `&event=<id>` or `&period=<id>` when a card is open.

### Timeline data

Events live in [`static/events.jsonc`](static/events.jsonc) and geological periods in [`static/geologicalPeriods.jsonc`](static/geologicalPeriods.jsonc), with every text in English and French. Run the tests after editing them: they check the data too.

Dates are calendar years, negative before the Common Era, with no year 0 (776 BCE is `-776`). Ages before present follow two rules: up to a million years they are counted from 2000 (b2k), so 11,700 years ago is `-9700`; beyond, a published age is simply negated (538.8 Ma is `-538800000`), since the 2000 years between year 0 and today are far below its precision. In English texts, write BCE/CE, as the dates on the cards do.

## 🧪 Testing

```bash
bun test
```

## 🏗️ Building

### Without Docker

To create a production version of the app (the build targets Bun through `@sveltejs/adapter-bun`):

```bash
bun run build
```

You can preview the production build with `bun run preview`.

### 🐳 With Docker

Copy `.env.example` to `.env`, then build and run the app:

```bash
docker compose up --build
```

The app is available at [http://localhost:3000](http://localhost:3000) (override with `APP_PORT` in `.env`). Timeline data files from `static/` are mounted over the production client assets so they can be updated without rebuilding.

Production releases are triggered by pushing a version tag. Once the checks below pass, the [CI workflow](.github/workflows/ci.yaml) builds and pushes the Docker image to GHCR (the tag becomes the app version), redeploys via `docker compose`, then creates a GitHub Release and a Sentry release.

## 🤝 Contributing

Lint and format the code with [Biome](https://biomejs.dev):

```bash
bunx biome check --write src
```

On every push and PR to `main`, and on every tag, the [CI workflow](.github/workflows/ci.yaml) runs `bun run check`, `bunx biome check src`, `bun test`, and `bun run build`. A tag is deployed only if they pass.

## 📄 License

Copyright © Adrien Carpentier. All rights reserved.

The source code and the timeline data are public so they can be read and improved, but this is not an open-source project:

- **Contributions are welcome** through issues and pull requests on this repository. By submitting a contribution, you agree that it may be included in the project and distributed with it.
- **No commercial use** of any kind.
- **No redistribution, republication or reuse** of the code or the data, in whole or in part, without prior written permission.

To ask for permission, open an issue.

## TODO

Future improvements to tackle (in priority order). Done items are removed: see the git history and the GitHub releases.

- [ ] **34 — Events shown by pile density** — Events appear from a zoom set by their editorial importance (`"importance": 1 | 2 | 3 | 4` in `events.jsonc`, thresholds in `EVENT_IMPORTANCE_MAX_VIEW_SPAN_YEARS` in `layout.ts`), the same over the whole timeline, so recent history still piles up at the right edge from zoom 5 until well past zoom 9. Idea: base it on density too, filling each pile up to the cards it holds without squeezing, in order of importance, computed per zoom over the whole timeline so panning never changes it.
- [ ] **27 — Piles that fill the whole height ("full fill")** — A pile that has room already stretches its gaps, the one between the hill band and its lowest card included, up to 1.5× the natural step (`EVENT_LANE_MAX_STRETCH` in `layout.ts`, used by `computePileSpacing` in `eventLanes.ts`). The remaining idea is to spread every pile evenly over the whole height (`EVENT_LANE_MAX_STRETCH = Infinity`). Downsides to handle first: a pile rescales whenever an event enters or leaves it while panning (vertical moves glide, which softens it), two-card piles end up far apart with very long talons, unfolded cards high up have less room, and side-by-side piles get different steps.
- [ ] **32 — Paper grain and vignette** — A very fine noise and a warm darkening at the edges of the paper, like an old printed sheet: one static SVG filter over the background, so no cost while panning; a darker grain at night (mockup A).
- [ ] **8 — Images in detail views** — Show an image at the top of an unfolded event card or geological period (`EventCard`, `GeologicalPeriodUnfolded`), never on folded cards. Neither data file has an image field any more: add an optional one (file, alt text in en and fr, author, licence, source URL), host the files in `static/images` (WebP, about 600px wide) and credit them under the image like the sources. Keep the Atlas look rather than a mix of photos: public-domain engravings and plates (Trouvelot, Flammarion, Haeckel, Charles R. Knight; Wikimedia Commons, Biodiversity Heritage Library, NYPL), free photos turned into a two-tone print in the card's ink by an SVG filter (NASA, ESA/Hubble, ESA/Webb, ESO, NOIRLab, Smithsonian Open Access, The Met; check each licence), and hand-drawn hatched SVG vignettes for abstract events (like `NavigatorMilestoneIcon.svelte`). No AI-generated images. As with sources, add an image only after opening its page and checking its licence.
- [ ] **36 — Cosmic calendar** — A mode where the axis shows the whole history squeezed into one year, after Carl Sagan: the Big Bang on 1 January at midnight, today on 31 December at midnight, so one day is about 37.8 million years and one second about 438 years (the dinosaurs appear around 25 December, Homo sapiens around 23:48 on 31 December). Only the labels change (axis ticks, card dates, navigator), not the geometry: a formatter next to those in `yearFormat.ts`. Toggled by an icon button drawn like the theme switch and the ammonite (one square, no label), in the header and, on small screens, in the dock's tools (`DockTools.svelte`), so it takes no room.
- [ ] **39 — Animated flight to an event** — Going to an event zooms out, pans, then zooms back in, as in Google Earth, instead of jumping there. The shared building block of search, shared `?event=` links, guided tours and Surprise me (37).
- [ ] **37 — Surprise me** — A button that opens a random event: zoom to fit it, centre it and unfold its card (the same path as opening an `?event=` link). An icon button like the others (a die, say), no label, in the header and, on small screens, in the dock's tools (`DockTools.svelte`). Best done after the animated flight (39): without it the button jumps to the event, with it you see where you leave from and where you land.
- [ ] **38 — Scrolling a turned card on other phone browsers** — On a phone held upright, where the app is turned by CSS, a finger scrolls an unfolded card's description through `touch-action: pan-x` (`src/app.css`): Chrome Android reads touch-action in screen coordinates, so the card's vertical is the screen's pan-x. Check Firefox Android and Safari iOS, with auto-rotate off. If one of them reads it in the card's coordinates, switch to `pan-x pan-y` and add `overscroll-behavior: contain`, so the gesture across the card doesn't reach the page (pull-to-refresh).
