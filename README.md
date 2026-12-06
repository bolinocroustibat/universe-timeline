# The Timeline of the Universe

An interactive web application for exploring and visualizing the complete history of the universe from the Big Bang to present day through a zoomable timeline interface.

## 📦 Tech stack

- [Bun](https://bun.sh) — package manager and production runtime
- [Svelte 5](https://svelte.dev) + [SvelteKit](https://kit.svelte.dev) — frontend
- [TypeScript](https://www.typescriptlang.org) - programming language
- [Vite](https://vite.dev) — build tool
- [Tailwind CSS](https://tailwindcss.com) — styling
- [Sentry](https://sentry.io) — error tracking
- [Biome](https://biomejs.dev) — linting and formatting

## 🔧 Environment Variables

Copy [`.env.example`](.env.example) to `.env` and adjust values as needed.

## 🤖 Coding modern Svelte with AI assistants like Cursor

[svelte-llm](https://svelte-llm.khromov.se) provides an up-to-date Svelte 5 and SvelteKit documentation via a Model Context Protocol (MCP) server.
Connect the MCP Server to your IDE / Coding Assistant following [svelte-llm](https://svelte-llm.khromov.se) documentation.

## 🤝 Contributing

Lint and format the code with [Biome](https://biome.sh) with:
```bash
bunx biome check --write src
```

On every PR to `main`, the [check-lint-and-build workflow](.github/workflows/check-lint-and-build.yaml) runs `bun run check`, `bunx biome check src`, and `bun run build`.

## 🚀 Developing

Once you've created a project and installed dependencies with `bun install` (or `npm install`), start a development server:

```bash
bun run dev

# or start the server and open the app in a new browser tab
bun run dev -- --open
```

## 🏗️ Building

### Without Docker

To create a production version of your app:

```bash
bun run build
```

You can preview the production build with `bun run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

### 🐳 With Docker

Copy `.env.example` to `.env`, then build and run the app:

```bash
docker compose up --build
```

The app is available at [http://localhost:3000](http://localhost:3000) (override with `APP_PORT` in `.env`). Timeline data files from `static/` are mounted over the production client assets so they can be updated without rebuilding.

Production releases are triggered by pushing a version tag. The [deploy workflow](.github/workflows/deploy.yaml) bumps the version, builds and pushes the Docker image to GHCR, redeploys via `docker compose`, then creates a GitHub Release and a Sentry release.

## TODO

Future improvements to tackle (in priority order). Done items are removed: see the git history and the GitHub releases.

- [ ] **25 — Abbreviate large dates** — `formatDate` only abbreviates exact multiples of a million or billion: 538,800,000 BCE stays in full instead of reading 538.8 million BCE.
- [ ] **18 — Readability of dense event clusters** — Zoomed out over recent history, dozens of events share a few pixels and their cards/labels stack too tightly to read (e.g. group or summarise them at low zoom).
- [ ] **12 — Keyboard support for pan arrows and navigator thumb** — The on-screen pan arrows only react to `pointerdown` (Enter/Space do nothing), and the navigator thumb (`role="slider"`, with `aria-valuemin`/`aria-valuemax`) has no arrow-key handling of its own when focused. (The left/right arrow keys already pan the timeline from anywhere on the page.)
- [ ] **10 — Touch scrolling of descriptions** — The wheel scrolls the description of an unfolded event card or geological period (`[data-scrollable]`), but a touch drag inside it pans the timeline instead.
- [ ] **27 — Piles that fill the height** — A pile of overlapping cards uses a fixed lane step (card height + `EVENT_LANE_PEEK_GAP_PX`) while it fits, and only compresses when it doesn't (`computeLaneStep` in `eventLanes.ts`). Two options:
  - *Capped stretch:* let the step grow to use the free height, up to about 1.5× the natural step, so large piles breathe while small ones barely stretch and panning causes only small jumps.
  - *Full fill:* spread every pile over the whole height with an even, dynamic step. Downsides to handle: a pile rescales whenever an event enters or leaves it while panning, two-card piles end up far apart with very long talons, unfolded cards high up have less room, and side-by-side piles get different steps.
- [ ] **28 — Animate cards moving in a pile** — When a card moves because another event joins or leaves its pile while panning (lane change, compression, or the stretch of #27), animate its vertical move instead of jumping. Only the vertical position should animate: horizontal moves follow the pan every frame and must stay instant, so cards never lag behind their talons.
- [ ] **29 — Richer period colours at night** — Period colours are mixed into the background in sRGB (`color-mix(in srgb, …)` in `GeologicalPeriodCard.svelte` and `GeologicalPeriodUnfolded.svelte`); at night the ICS yellows and oranges turn khaki and brown. Mixing in OKLCH could keep more of their saturation.
- [ ] **15 — Loading error message** — If the data files fail to load, the timeline renders empty with no message; show an error state. Also report the failure to Sentry (today it is only a `console.error` in `Content.svelte`), and add a format test for `geologicalPeriods.jsonc` like `eventsData.test.ts`. Low priority: the data are static files served with the app.
- [ ] **8 — Images in detail views** — Show event/geological-period images in expanded states (`EventCard`, `GeologicalPeriodUnfolded`); image paths already exist in `static/events.jsonc` and `static/geologicalPeriods.jsonc`.
- [ ] **23 — Refresh the design snapshot** — `docs/design/canvas/` predates the fixed-bounds boards (walls) and the later tweaks; copy the live canvas again and mark the bell shape as decided (rounded).
