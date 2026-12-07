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

Production releases are triggered by pushing a version tag. The [deploy workflow](.github/workflows/deploy.yaml) bumps the version, builds and pushes the Docker image to GHCR, redeploys via `docker compose`, then creates a GitHub Release and a Sentry release.

## 🤝 Contributing

Lint and format the code with [Biome](https://biomejs.dev):

```bash
bunx biome check --write src
```

On every push and PR to `main`, the [check-lint-and-build workflow](.github/workflows/check-lint-and-build.yaml) runs `bun run check`, `bunx biome check src`, `bun test`, and `bun run build`. The deploy workflow, run on tags, does not wait for it.

## 📄 License

Copyright © Adrien Carpentier. All rights reserved.

The source code and the timeline data are public so they can be read and improved, but this is not an open-source project:

- **Contributions are welcome** through issues and pull requests on this repository. By submitting a contribution, you agree that it may be included in the project and distributed with it.
- **No commercial use** of any kind.
- **No redistribution, republication or reuse** of the code or the data, in whole or in part, without prior written permission.

To ask for permission, open an issue.

## TODO

Future improvements to tackle (in priority order). Done items are removed: see the git history and the GitHub releases.

- [ ] **33 — Navigation for small screens** — On a phone held sideways, the header (`Header.svelte`, 56px: title, display toggles, theme and language), the navigation dock (navigator and zoom, `Main.svelte`) and the credits line take a large share of a height of about 375px, at the expense of the timeline. On small screens, drop the header and fold the navigation tools: e.g. a compact bar, or a menu button over the timeline, that unfolds the settings (display toggles, theme, language), the navigator and the zoom on demand, or collapses while panning. The title can live in that menu or fade in briefly on load, so the timeline gets most of the height.
- [ ] **34 — Events shown from a given zoom (editorial importance)** — A new field in `events.jsonc` decides from which zoom an event is drawn, so the wide views keep only landmarks and the details appear as you zoom in. Rather than a raw zoom level (the scale in `src/lib/constants/zoom.ts` can change), an importance tier, e.g. `"importance": 1 | 2 | 3`: 1 always shown, 2 and 3 from zoom thresholds kept in `src/lib/constants/layout.ts`. An event without the field stays always shown, so nothing disappears by accident. Filter in `Content.svelte` next to `isEventRangeVisible`, before `buildEventLayouts()` (hidden events take no lane and draw no hill). To handle: an event opened from a link (`?event=`) or selected stays shown whatever the zoom; events entering or leaving at a threshold fade rather than pop; optionally a discreet hint that more events appear when zooming in; validate the field in `eventsData.test.ts`. It also lightens the dense clusters at low zoom (110 events stacked into about 90 lanes at zoom 1), where piles compress like a deck and most cards show only their title line.
- [ ] **12 — Keyboard support for pan arrows and navigator thumb** — The on-screen pan arrows only react to `pointerdown` (Enter/Space do nothing), and the navigator thumb (`role="slider"`, with `aria-valuemin`/`aria-valuemax`) has no arrow-key handling of its own when focused. (The left/right arrow keys already pan the timeline from anywhere on the page.)
- [ ] **10 — Touch scrolling of descriptions** — The wheel scrolls the description of an unfolded event card or geological period (`[data-scrollable]`), but a touch drag inside it pans the timeline instead.
- [ ] **27 — Piles that fill the whole height ("full fill")** — A pile that has room already stretches its gaps, the one between the hill band and its lowest card included, up to 1.5× the natural step (`EVENT_LANE_MAX_STRETCH` in `layout.ts`, used by `computePileSpacing` in `eventLanes.ts`). The remaining idea is to spread every pile evenly over the whole height (`EVENT_LANE_MAX_STRETCH = Infinity`). Downsides to handle first: a pile rescales whenever an event enters or leaves it while panning (vertical moves glide, which softens it), two-card piles end up far apart with very long talons, unfolded cards high up have less room, and side-by-side piles get different steps.
- [ ] **32 — Paper grain and vignette** — A very fine noise and a warm darkening at the edges of the paper, like an old printed sheet: one static SVG filter over the background, so no cost while panning; a darker grain at night (mockup A).
- [ ] **8 — Images in detail views** — Show an image in an unfolded event card or geological period (`EventCard`, `GeologicalPeriodUnfolded`). The `image` field exists in both data files, but only 2 events of 110 have one (Big Bang, solar system) and no period does: images must be found first, under a compatible licence.
- [ ] **35 — Sources on each card** — A `sources` field in `events.jsonc` (and `geologicalPeriods.jsonc`), e.g. a list of `{ label, url }` (Wikipedia, a paper), shown as small links at the bottom of an unfolded card or period. It backs up the dates, the more so as the uncertainty margins are already sourced. Validate the field (URLs, labels in both locales where needed) in `eventsData.test.ts`.
- [ ] **36 — Cosmic calendar** — A mode where the axis shows the whole history squeezed into one year, after Carl Sagan: the Big Bang on 1 January at midnight, today on 31 December at midnight, so one day is about 37.8 million years and one second about 438 years (the dinosaurs appear around 25 December, Homo sapiens around 23:48 on 31 December). Only the labels change (axis ticks, card dates, navigator), not the geometry: a formatter next to those in `formatters.ts`. Toggled by an icon button in the header, drawn like the theme switch and the ammonite (one square, no label), so it takes no room.
- [ ] **37 — Surprise me** — A button that opens a random event: zoom to fit it, centre it and unfold its card (the same path as opening an `?event=` link). An icon button in the header like the others (a die, say), no label; on small screens it goes in the menu of #33.
