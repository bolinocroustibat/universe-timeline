# Flight to an event and Surprise me

Implementation plan for README TODO **39** (animated flight to an event) and **37** (Surprise me), in one plan: the flight is the building block, Surprise me its first user.

## Goal

- **39**: going to an event zooms out, pans, then zooms back in, as in Google Earth, instead of jumping there. You see where you leave from and where you land.
- **37**: a die button opens a random event: it flies to it, fits it on screen, then unfolds its card.

```mermaid
flowchart LR
  die[SurpriseButton header / DockTools] -->|requestSurprise| store[surpriseStore]
  store --> content[Content.svelte]
  content -->|pickSurpriseEvent| pick[surpriseEvent.ts]
  content -->|onFlyToEvent range, onLanded| main[Main.svelte]
  main -->|getFitZoomLevel| viewport[timelineViewport.ts]
  main -->|createFlight / flightFrame| flight[timelineFlight.ts]
  main -->|onLanded| content
  content -->|selection = event| card[unfolded card]
```

## Where things stand

- `Main.svelte` owns the view: `leftEdgeYearOffset` and the span on screen, `viewportYearSpan`, read from `yearSpanTween` (a 180 ms log-scale glide between two zoom levels). `zoomAnchor` keeps a year in place while the span glides. `finishZoomAnimation()` is called by every handler that moves the view (drag, wheel, arrows, navigator, zoom buttons) before it moves it.
- A shared `?event=<id>` link opens its card through `openInitialSelection()` in `Content.svelte`, which calls `onCenterOn(center)`. Main centres on the event (unless the link gives `at`) and keeps the link's zoom, or the default one: a hand-written `?event=3` doesn't fit the event on screen.
- The open event stays drawn whatever the zoom (`visibleEvents` in `Content.svelte`), so a card selected at landing shows even when its importance tier is hidden at that zoom.
- The header's square buttons (`StrataToggle`, `ThemeToggle`) sit in `DisplayToggles.svelte`. On small screens they move to `DockTools.svelte`. `helpStore.ts` shares state between a header button and its dock copy.

## Design

### 1. The flight path: `src/lib/utils/timelineFlight.ts` (pure, tested)

The flight follows van Wijk and Nuij's "Smooth and efficient zooming and panning" (2003), the path used by Google Earth and by `d3.interpolateZoom`. The view is a pair (centre year `u`, span `w`). The path from `(u0, w0)` to `(u1, w1)` is the shortest one in a space where zooming out costs less than panning far while zoomed in. It zooms out just enough to see both ends, pans, and zooms back in. When the two centres are close, it reduces to a plain zoom.

- `createFlight(from: FlightView, to: FlightView, rho = Math.SQRT2): Flight` returns `{ length: number, at(s: number): FlightView }`, with `s` from 0 to 1. Write it ourselves (about 40 lines), without adding `d3-interpolate`. The formulas are short and the case `u0 ≈ u1` needs its own branch (pure zoom: `w = w0 · e^{±ρ S s}`).
- `getFlightDurationMs(length: number): number`: proportional to the path length, clamped to `FLIGHT_MIN_MS` … `FLIGHT_MAX_MS` (start with 700 ms and 2,400 ms). The constants go in `src/lib/constants/layout.ts`.
- Easing: `cubicInOut` on `s`, so it leaves and lands gently.
- Numbers: centres run up to 1.4 × 10¹⁰ years and the span ratio up to about 10⁷ (13.8 billion years to the deepest zoom's 1,000). The formulas only use ratios and `exp` / `cosh` / `sinh`, so doubles hold. A test covers this extreme case.

Tests (`timelineFlight.test.ts`): it ends exactly on both ends; it rises above the larger of the two spans when the centres are far apart; it reduces to a monotonic zoom when the centres are equal; the duration is clamped; the extreme span case holds.

### 2. Fitting an event: `getFitZoomLevel()` in `timelineViewport.ts` (pure, tested)

`getFitZoomLevel(range: EventDateRange): number`: the deepest zoom level whose span holds the event's extent (`range.start` … `range.end`, uncertainties included) in `FLIGHT_FIT_RATIO` of the screen (start with 0.6). It is capped at `MAX_ZOOM_LEVEL` for an event of a single year. A level, not a free span, so the landing view is one the zoom buttons know, with its graduations, and `$zoomLevel` stays true.

The landing centre is `range.center`, passed through `getCenteredLeftEdgeOffset()`. An event near the present or the Big Bang lands off-centre, clamped like any other view.

Tests: a short event gets the deepest level; a long one gets a level that holds it; a one-year event gets `MAX_ZOOM_LEVEL`.

### 3. Flying in `Main.svelte`

Main keeps every viewport handler, as AGENTS.md asks, and gets one more: `flyToEvent(range, onLanded)`.

- **Departure**: `finishZoomAnimation()`, then compute the target view (`getFitZoomLevel`, clamped centre) and the flight from the current view. Start a `requestAnimationFrame` loop.
- **Each frame**: `{ u, w } = flight.at(ease(elapsed / duration))`. Set the span through `yearSpanTween.set(w, { duration: 0 })` and the position through `getCenteredLeftEdgeOffset(u, w)`. Set `$zoomLevel` to `getNearestZoomLevel(w)`, so the zoom indicator follows the flight. Layout and graduations already follow a free span, as during a zoom glide.
- **Landing**: snap to the target level and centre, then call `onLanded()`. Content unfolds the card there.
- **Interruption**: a pointer down, a wheel, a key, the navigator or a zoom button cancels the flight where it is. `cancelFlight()` is called at the top of `finishZoomAnimation()`, which they all already call. A cancelled flight snaps `$zoomLevel` to the nearest level and glides there (180 ms, like a zoom), and `onLanded` is not called. The card doesn't open somewhere the user has left.
- **`prefers-reduced-motion`**: no flight. Jump to the target view and land at once, like the zoom tween with duration 0.
- **URL**: nothing to change. The debounced writer (300 ms) writes the landing view and the card once the flight has settled.

### 4. Surprise me

- **Store** `src/lib/stores/surpriseStore.ts`: `requestSurprise()` bumps a counter, like `helpStore`, so the header's die and the dock's die share it. It holds a request, not viewport state: the view stays in Main.
- **Picking** `src/lib/utils/surpriseEvent.ts`: `pickSurpriseEvent(events, seenIds, random = Math.random)` picks uniformly among the events not yet drawn in this visit (a shuffle bag), and never the open one. Once all have been drawn, the bag fills again. Tests inject `random`.
- **Content**: on a new request, once the data has loaded, it picks an event, closes the open card and calls a new prop `onFlyToEvent(range, onLanded)`. `onLanded` sets `selection` to the event.
- **Button** `src/lib/components/header/SurpriseButton.svelte`: an engraved die (a 24×24 SVG drawn like the ammonite, three or five pips), one square button with no visible label. It is localized through `aria-label` and `title` ("Surprise me" / "Surprends-moi"). It sits in `DisplayToggles.svelte` next to the strata and the theme, and in `DockTools.svelte` on small screens. It is not a toggle, so it has no `aria-pressed`.
- **Mockup first**: `docs/design/mockups/surprise-button.html`, with two or three dice in the header and the dock. It is kept and updated with the chosen design.

### 5. Shared `?event=` links

A link that opens an event without `zoom` (hand-written, like `?event=3`) lands on `getFitZoomLevel` instead of keeping the default zoom: the same target as Surprise me. On page load it **jumps** there, without a flight: there is no view yet to leave from, and the help bubble and the card must not wait. A link written by the app always has `at` and `zoom`, and keeps them.

## Order of work

1. `timelineFlight.ts` + tests, `getFitZoomLevel` + tests, the constants.
2. `flyToEvent` / `cancelFlight` in Main, tried from the debug panel or the console on a few events: near (same pile), far (Big Bang → today), at the edges (the present, the first second).
3. The fit zoom for `?event=` links without `zoom`.
4. The mockup of the die, then the store, the picking + tests, the button in the header and the dock.
5. Remove 37 and 39 from the README TODO, and add `timelineFlight.ts` and `getFitZoomLevel()` to the list of pure modules in AGENTS.md.

## Checks

- `bun test`, `bun run check`, `bunx biome check src`.
- By hand on a computer and a phone (turned by CSS): flights near and far, interruption by a finger, the wheel and an arrow key; reduced motion; the URL after landing; a die pressed again mid-flight starts a new flight from where the view is.
- Performance: a 2.4 s flight recomputes the layouts every frame across many zoom levels, much longer than a 180 ms zoom. Watch the frame rate on a phone. If it drops, cut the cards' fades during the flight. Event tiers still appear and disappear on the way.

## Open questions

- **Weighting the die**: uniform over the events weighs toward recent history, which holds many of them (tier 4). The alternative is to weight by importance (tiers 1–2 more often). Start uniform, and decide after trying it.
- **Other users of the flight** (later, not in this plan): the navigator's milestones, search and guided tours could fly too.
