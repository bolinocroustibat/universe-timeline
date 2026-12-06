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

Future UX improvements to tackle (in priority order):

- [x] **1 — Timeline as content background** — `TimelineGrid` inside `Content`: **full-height vertical tick grid** behind geological periods and events; **date labels on a reserved bottom band** that foreground never covers. Reclaims the vertical space formerly used by the dedicated timeline strip for the timeline navigator. Full spec: [docs/plans/timeline-as-content-background.md](docs/plans/timeline-as-content-background.md). *Later (optional):* slight transparency on fills so grid lines show through the middle of the canvas.
- [x] **2 — Timeline navigator** — *Depends on #1.* Dedicated strip (~48–56px) below the content area (replacing the former dedicated timeline strip), outside `pan-container`. **Horizontal** layout, same axis as the main timeline (Big Bang left, today right): upper row is a linear track with a scrollbar-style thumb (**position** = viewport center year; **fixed minimum width**, not proportional span); lower row shows the formatted center date centered under the thumb (edge-clamped), plus zoom tier label from `tierId` in `src/lib/constants/zoom.ts`. Draggable thumb for coarse navigation; label updates live while panning. Full spec: [docs/plans/timeline-navigator.md](docs/plans/timeline-navigator.md).
- [x] **3 — Zoom-dependent event uncertainty spans** — When `dateUncertainty` is visually meaningful at the current zoom, render an event as a horizontal span in the **events zone** (lower band); otherwise keep the point marker + card. Full spec: [docs/plans/geological-periods-and-uncertainty-spans.md](docs/plans/geological-periods-and-uncertainty-spans.md).
- [x] **4 — Lane stacking for overlapping event spans/cards** — When multiple events or uncertainty spans overlap horizontally, assign vertical lanes with peek spacing so each item stays readable and clickable.
- [x] **5 — Event colors in data** — `color` (free hex values, outside the Atlas palette) is replaced by an optional `ink` naming one of the eight Atlas inks (`vermilion`, `indigo`, `ochre`, `verdigris`, `violet`, `madder`, `bistre`, `graphite`). Events without one cycle through the inks; hatch patterns always cycle, so neighbours sharing an ink still cross-hatch (`src/lib/utils/eventInks.ts`).
- [x] **6 — Geological period uncertainty rendering** — Across a boundary's uncertainty (the later period's `startUncertainty`), the earlier period's colour fades into the later one's (`getGeologicalPeriodStartFadeWidth` in `geologicalPeriodLayout.ts`); below 3 px it stays a plain line.
- [x] **7 — Shareable URLs** — The URL holds the view and the open card (`?at=-4540000000&zoom=8&event=3`, or `&period=33`): `at` is the calendar year at the centre of the screen, so a link shows the same date on any screen width. It is updated 300 ms after the view settles, without adding history entries, and a link reopens the view and the card (`src/lib/utils/timelineUrl.ts`, `Main.svelte`). The default view keeps a bare `/`.
- [ ] **8 — Images in detail views** — Show event/geological-period images in expanded states (`EventCard`, `GeologicalPeriodUnfolded`); image paths already exist in `static/events.jsonc` and `static/geologicalPeriods.jsonc`.
- [x] **9 — Date ranges for geological periods** — An unfolded period shows its span as an age with each bound's margin ("443.8 ± 0.75 – 419.62 million years ago", `formatGeologicalPeriodSpan`).
- [ ] **10 — Touch scrolling of descriptions** — The wheel scrolls the description of an unfolded event card or geological period (`[data-scrollable]`), but a touch drag inside it pans the timeline instead.
- [x] **11 — Smoother wheel / trackpad zoom** — The first wheel event of a gesture zooms one level (a mouse notch); the rest of the gesture must add up `WHEEL_ZOOM_STEP_PX` (`PINCH_ZOOM_STEP_PX` for a pinch) per extra level, at most one level every `WHEEL_ZOOM_COOLDOWN_MS` (`src/lib/utils/wheelZoom.ts`). A `deltaZ` pinch no longer also zooms through `deltaY`.
- [ ] **12 — Keyboard support for pan arrows and navigator thumb** — *Partly done:* the left/right arrow keys now pan the timeline from anywhere on the page (`Main.svelte`). Still to do: the on-screen pan arrows only react to `pointerdown` (Enter/Space do nothing), and the navigator thumb (`role="slider"`, with `aria-valuemin`/`aria-valuemax`) has no arrow-key handling of its own when focused.
- [x] **13 — Keyboard access to events and geological periods** — Cards and period bands are focusable and open with Enter/Space; Escape closes the unfolded event or period; both also have a close button (×).
- [x] **14 — Locale detection and first paint** — Without a saved choice, the locale follows the browser's languages (`detectLocale` in `localeStore.ts`); only a locale picked in the selector is saved. The page is still rendered in English on the server, so in another locale the inline script in `app.html` hides it until the app has switched its text (`+layout.svelte` reveals it, a 2 s timer is the fallback). *Later (optional):* render the right locale on the server (cookie or `Accept-Language`), which needs a per-request locale instead of the global store.
- [ ] **15 — Loading error message** — If the data files fail to load, the timeline renders empty with no message; show an error state.
- [x] **16 — Consistent zoom fallback** — `getZoomScale(level)` (`src/lib/constants/zoom.ts`) falls back to the `DEFAULT_ZOOM_LEVEL` scale everywhere, instead of `ZOOM_SCALES[4]` or `ZOOM_SCALES[0]`.
- [x] **17 — Cache the geological period index** — `buildGeologicalPeriodIndex` (lookups, depths, bands sorted by start) runs once per data load in `Content.svelte`; each frame only filters the visible periods, takes neighbours from the sorted bands and marks the ancestors of visible periods.
- [ ] **18 — Readability of dense event clusters** — Zoomed out over recent history, dozens of events share a few pixels and their cards/labels stack too tightly to read (e.g. group or summarise them at low zoom).
- [x] **19 — Official stratigraphic colors** — Every period has its ICS chart colour (`color` in `geologicalPeriods.jsonc`, checked against the official `chart.ttl` of i-c-stratigraphy), fitted to the Atlas look by `adaptToAtlas` (`geologicalPeriodColors.ts`): same hue, chroma and lightness capped so the chart's pure yellows and magentas read as inks.
- [x] **20 — Lone intervals keep their hill** — Every interval in the bottom lane, lone or not, now rests on top of its hill, so fixed (wall) and uncertain (slope) bounds read the same everywhere. The former "grounded" special case (card directly on the axis) was removed.
- [x] **21 — Real lasting events in the data** — Events are either `{ date, dateUncertainty }` or lasting `{ startDate, startUncertainty, endDate, endUncertainty }` (checked by `eventsData.test.ts`). Converted from Wikipedia: reionization, Cambrian explosion, Pangaea and Gondwana (each merged with its "beginning of breakup" event), Younger Dryas (start and end merged), Last Glacial Period, pyramids of Giza, Isthmus of Panama, Roman Empire. Added: Late Heavy Bombardment, Great Oxidation Event, Bronze and Iron Ages in the Near East, Mongol Empire, both World Wars.
- [x] **22 — Vesuvius date** — The eruption of Vesuvius is now dated `79` (AD 79) instead of `-79`. The other Antiquity dates were checked: no other sign slip. (Not a sign issue, but worth a look: the Egyptian pyramids are dated −3000 ± 250 years, which leaves out Khufu, around −2560.)
- [ ] **23 — Refresh the design snapshot** — `docs/design/canvas/` predates the fixed-bounds boards (walls) and the later tweaks; copy the live canvas again and mark the bell shape as decided (rounded).
- [x] **24 — Data review leftovers** — Toba dated −71,900 (~74,000 years ago), the two Neolithic events merged into one lasting event (−10,000 to −8,000), the Siberian Traps now last ~2 Myr; all event dates were re-checked against Wikipedia.
- [ ] **25 — Date formatting** — `formatDate` only abbreviates exact multiples of a million or billion (538,800,000 BCE stays in full). *Done:* years under 10,000 no longer take a thousands separator ("1929 CE").
- [x] **26 — Lives instead of births** — Buddha, Jesus and Muhammad are now lasting "life of…" events, each bound with its uncertainty (Buddha's two chronologies, 563–483 or 480–400 BC, are both covered).
- [ ] **27 — Piles that fill the height** — A pile of overlapping cards uses a fixed lane step (card height + `EVENT_LANE_PEEK_GAP_PX`) while it fits, and only compresses when it doesn't (`computeLaneStep` in `eventLanes.ts`). Two options:
  - *Capped stretch:* let the step grow to use the free height, up to about 1.5× the natural step, so large piles breathe while small ones barely stretch and panning causes only small jumps.
  - *Full fill:* spread every pile over the whole height with an even, dynamic step. Downsides to handle: a pile rescales whenever an event enters or leaves it while panning, two-card piles end up far apart with very long talons, unfolded cards high up have less room, and side-by-side piles get different steps.
- [ ] **28 — Animate cards moving in a pile** — When a card moves because another event joins or leaves its pile while panning (lane change, compression, or the stretch of #27), animate its vertical move instead of jumping. Only the vertical position should animate: horizontal moves follow the pan every frame and must stay instant, so cards never lag behind their talons.
- [ ] **29 — Richer period colours at night** — Period colours are mixed into the background in sRGB (`color-mix(in srgb, …)` in `GeologicalPeriodCard.svelte` and `GeologicalPeriodUnfolded.svelte`); at night the ICS yellows and oranges turn khaki and brown. Mixing in OKLCH could keep more of their saturation.
