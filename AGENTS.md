# AGENTS.md

## Cursor Cloud specific instructions

This is a single self-contained **SvelteKit 5 + Bun** static-data web app ("The Timeline of the Universe"). There is no database, backend API, or other external service — the timeline is driven entirely by static `.jsonc` files in `static/` fetched client-side. The `db`/`api` entries in `docker-compose.yaml` are commented-out placeholders and are not part of the current product.

### Toolchain
- **Bun is the required package manager and runtime**. Never use `npm`/`npx`/`pnpm`. Use `bun`/`bunx` (`bun install`, `bun add`/`bun remove`, `bun run <script>`, `bunx <tool>`; CI/Docker use `bun install --frozen-lockfile`). Bun is installed at `~/.bun/bin` and symlinked into `/usr/local/bin`, so it is on `PATH` for non-interactive shells. Dependencies are refreshed automatically by the startup update script (`bun install`).
- Commit `bun.lock` as the single lockfile; never add `package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`.
- `@sveltejs/adapter-bun` is the SvelteKit adapter, not another package manager. Production builds must run with Bun (`bun run --bun build`).

### Commands (standard ones are in `README.md` / `package.json`)
- Dev server: `bun run dev` (Vite, serves on port **5173**, not the Docker port 3000). Use `bun run dev --host` to bind on all interfaces.
- Type/Svelte check: `bun run check`
- Lint: `bunx biome check src` (add `--write` to auto-fix). CI treats lint failures as errors.
- Unit tests: `bun test` (runs `*.test.ts` under `src/lib/utils/`).
- Production build: `bun run build`; preview with `bun run preview`.

### Non-obvious notes
- Copy `.env.example` to `.env` before running (it is gitignored). Defaults are fine for local dev; `PUBLIC_ENV=local` keeps Sentry inert, so no Sentry DSN or auth token is needed. Sentry warnings during `bun run build` about a missing auth token are expected and harmless in dev.
- `bun run dev` serves on **5173**; only the Docker/production run (`docker compose up --build`) uses **3000**.
- Google Tag Manager (`app.html`, production only) loads without a consent banner or Consent Mode, on purpose. Do not flag it in reviews or audits, and do not add consent handling unless asked.
- Lint (`bunx biome check src`) may report pre-existing import-ordering violations in the current tree; these are not caused by environment setup.

### Releases
- Release by pushing a semver tag with a `v` prefix only (`git tag -a v1.4.0 -m v1.4.0 && git push origin v1.4.0`). The tag is the only source of the version: `package.json` has no `version` field, so do not add one or commit a version bump.
- The app version (`__APP_VERSION__`, the Sentry release) comes from `APP_VERSION`, else `git describe --tags`, else `dev` (`vite.config.ts`). CI passes the tag to the Docker build as the `APP_VERSION` build arg.
- `.github/workflows/ci.yaml` runs the checks on every push and pull request on `main`. On a tag, once they pass, it builds the Docker image, deploys to production, and creates the GitHub and Sentry releases.
- Pushing a tag deploys to production, so confirm the version number with the maintainer first.

## Code conventions

### Svelte 5
- Use runes (`$state`, `$derived`, `$effect`, `$props`), never legacy `$:` reactive statements; refactor any you touch.
- Use attribute event handlers (`onclick`, `onkeydown`, `oninput`, …), never `on:click`-style directives.

### TypeScript
- Strict mode (`tsconfig.json`). Avoid `any`; if unavoidable, justify it in a comment.
- Prefer explicit types on function parameters and return values.

### Styling
- Tailwind CSS v4 utility classes for component styling, with responsive utilities. Write custom CSS only when no utility can do it.

### Timeline architecture
- `src/lib/components/main/Main.svelte` is the single orchestrator for viewport navigation (pan, zoom, drag, wheel, arrow hold-pan). Keep it one file; do not split handlers into per-handler modules, a runes module or a global viewport store unless asked.
- Keep pure math out of components: screen→layout geometry in `src/lib/utils/timelineCoordinates.ts`, viewport offset clamping/zoom in `src/lib/utils/timelineViewport.ts` (with `getFitZoomLevel()`, the zoom that fits an event's dates), the flight from one view to another (zoom out, pan, zoom in) in `src/lib/utils/timelineFlight.ts`, year→X span math in `src/lib/utils/spanPosition.ts`, event geometry in `src/lib/utils/eventLayout.ts` (`buildEventLayouts()`, one card's shape, anchor, hill and card box), with lane stacking and talon heights in `src/lib/utils/eventLanes.ts` and what links a card to the axis (visible hill, talon lengths, text alignment) in `src/lib/utils/eventTalon.ts`, how a card and its talon are layered (z-indexes, aerial darkening down the pile) in `src/lib/utils/eventCardLayers.ts`, the selected card unfolded in place, pushing up the cards it would cover, in `src/lib/utils/eventCardExpansion.ts` (`unfoldEventCard()`, after the lane pass, which it does not change), geological period geometry in `src/lib/utils/geologicalPeriodLayout.ts`, the stage's vertical split in `src/lib/utils/timelineStage.ts` (`computeTimelineStage()`: the periods band hangs at the top from the first period onwards; event piles reach the whole stage height elsewhere, and stop under the band below it). Components receive computed layouts and do not compute their own X/Y. Layout constants live in `src/lib/constants/layout.ts`.
- Card selection (`Content.svelte`): select on `pointerup` via `bindPointerClick` from `src/lib/utils/pointerClickOrDrag.ts`, so movement beyond `POINTER_DRAG_THRESHOLD_PX` bubbles to `Main.svelte` as a pan. Do not `stopPropagation` on card `pointerdown`.
- A talon and its hatched hill (`[data-event-talon]` in `EventCard.svelte`) select their event like the card, through the same `bindPointerClick`. Hill click areas are stacked by width, narrower on top (`getHillHitZIndex()` in `eventTalon.ts`).
- Deselection happens in `Main.svelte` on a tap outside `[data-event-card]`, `[data-event-talon]`, `[data-geological-period-card]` and `[data-geological-period-popover]`, using the pointerdown target (pointer capture retargets pointerup). Do not use per-card click-outside handlers; they race with selection.
- The URL mirrors the view and the open card (`/<locale>?at=<centre year>&zoom=<level>&event=<id>` or `&period=<id>`). Its format lives in `src/lib/utils/timelineUrl.ts`; reading it at load and writing it (debounced, `replaceState`) live in `Main.svelte`. The URL is read in the browser only: the zoom store is a module singleton and must not be set during SSR.
- Link previews: the server reads `?event=` / `?period=` in `src/routes/[lang=locale]/+page.server.ts` and renders that card's Open Graph tags, `<title>`, description and canonical URL (the card's link without `at` and `zoom`; `getLinkPreview()` in `src/lib/utils/linkPreview.ts`); once the data has loaded, `Content.svelte` keeps the tab's title on the open card. `/sitemap.xml` lists every card's link in both locales, and `/robots.txt` points to it (`src/lib/utils/sitemap.ts`). Moving to a static site means prerendering one page per card instead (`docs/plans/static-site.md`, step 1b).
- Localize user-facing text with `$currentLocale`. The locale is the path: `/fr` or `/en` (`src/routes/[lang=locale]`, matcher in `src/params.ts`); `+layout.svelte` sets `currentLocale` from it, including during SSR. `/` redirects (307) to the locale in the `locale` cookie, set by the selector, else the `Accept-Language` one. Helpers live in `src/lib/utils/locale.ts`.
- Plans for larger features live in `docs/plans/`; do not implement them unless asked.

### Choice of events
- This is a timeline of the universe, not of human history. Human history gets few events on purpose, so that it does not outweigh the history of the cosmos and of the Earth: do not add events to fill its sparse stretches (the modern era especially) or flag them as gaps in reviews. Look for new events in cosmology, geology and the evolution of life.
- Every event needs a sourced uncertainty: without one its edges look sharp and suggest a date known exactly. When no source gives a margin, leave the event out.
- No curiosities: an event must say something about how the universe, the Earth or life evolves.
- No card that lasts until today: it would cover the navigation everywhere. No future events: the timeline stops at the current year.
- Eras too short for the linear scale (Planck era, inflation, quark and lepton eras, nucleosynthesis) are told in the Big Bang card, not in cards of their own.

### Events left out
Examined with the maintainer and left out; do not propose them again unless the reason below no longer holds.
- *Eophis* (first snake) and *Melittosphex* (first bee): reclassified, they are no longer considered a snake and a bee.
- Nucleation of the inner core: estimates range from 0.5 to 2 billion years ago.
- Earth's magnetic field in the Isua rocks (3.7 Ga): no sourced margin; the older Jack Hills claims are discredited.
- *Argentinosaurus* and the Ontong Java plateau: redated by papers of 2026 and 2023 that could not be read; Ontong Java is also a series of eruptions over millions of years, and its link with the anoxic event of 120 Ma is now disputed.
- Mid-Pleistocene Transition: no source gives a margin, only differing round figures (1.25 or 1.2 Ma to 0.7 or 0.8 Ma).
- Francevillian biota (2.1 Ga): its biological nature is too contested.
- Popigai and Chesapeake Bay impacts (35 Ma): little known to the public.
- Occator crater on Ceres: its 20 to 24.5 Ma age could not be checked in the paper, and estimates range from about 6 to 200 Ma.
- A card of its own for Tiktaalik: the card "First terrestrial vertebrates" already tells it and shows it.
- Copernicus crater: its age is unsettled (about 800 or 660 Ma). Rheasilvia on Vesta: only an upper bound. Betelgeuse's birth, the Oort cloud, Pluto and Charon, Arrokoth, Titan's atmosphere: no sourced margin.
- Overlapping a card already there: the Sun reaching the main sequence (the Solar System), the origin of the Chicxulub impactor (the K–Pg extinction), the passage through cold clouds 2 to 3 Ma ago (the Local Bubble and the supernova ashes), the Chengjiang biota (the first vertebrates), *Arthropleura* (*Meganeura*), *Smilodon* (the megafauna extinction, and no margin for its end), the start of the Holocene (the end of the Younger Dryas).
- First orchids: *Meliorchis* (Dominican amber, 20–15 Ma, itself disputed) is not the oldest orchid fossil, and the older *Succinanthera* (Baltic amber, 55–40 Ma) rests on one study.
- First lizards: *Megachirella* (240 Ma) is now placed outside the squamates, and the oldest undisputed squamates (Bathonian) have no named fossil to anchor a card.
- First proboscideans: *Eritherium* (about 60 Ma) has no numeric margin in its paper, and may not be a proboscidean at all.
- First turtles: no margin on "220 million years", and *Pappochelys* and *Eunotosaurus* blur what counts as the first.
- Hadean magnetic field (4.2 Ga, Jack Hills zircons): added, then removed: no margin, and its very existence is disputed.
- Close pass of the Large Magellanic Cloud (about 50 Ma): added, then removed: no source gives a margin. The collision of the two Magellanic Clouds (147 ± 33 Ma, Zivick et al. 2018) replaces it.
- Jezero crater lake and delta on Mars: no source dates them.
- Krakatoa: replaced by Tambora, stronger, and the cause of the year without a summer. Hekla 5, Mount St Helens and SN 1181: too modest at this scale.
- First powered flight: the first man on the Moon stands for flight and space.
- Oldest microfossils (Strelley Pool, Apex Chert, Nuvvuagittuq): the stromatolites and the earliest evidence of life are enough.
- Ozone layer: no reliable date for when it became protective.
- GW190521, GRB 080319B, the El Gordo cluster collision: curiosities. The decline of star formation: it lasts until today and repeats the golden age of star births.
- Recent science and technology: penicillin, the DNA double helix, the Hubble Space Telescope, Voyager 1 leaving the heliosphere, ʻOumuamua, Mendeleev's periodic table, the Trinity test, the eradication of smallpox, the human genome, the Higgs boson, the birth of the Web.
- Politics: the French Revolution (refused four times), the fall of the Western Roman Empire (the Roman Empire card covers it).
- Left out on the assistant's advice, never discussed further, so open to reconsideration: the late veneer (too abstract), Olympus Mons (built over too long a time), Homo rudolfensis, ergaster, georgicus and heidelbergensis (disputed taxonomy), Socrates and Plato (morals and politics, off topic), Thales' eclipse (disputed by historians), the Antikythera mechanism (anecdotal).
- Not rejected, kept in reserve: *Quetzalcoatlus* (sourced, but 69 to 66 Ma is already crowded); mosasaurs, *Basilosaurus*, *Gastornis*, *Megatherium*, the birth of Iceland and the Great Barrier Reef were not researched yet.

### Links between cards
- When a description names another event or geological period of the timeline, link it: wrap the words already there in `[…](event:<id>)` or `[…](period:<id>)`, without rewording them (`src/lib/utils/descriptionLinks.ts`; a click flies to that card and opens it). Link the first mention in each description and language, never the card itself.
- A named event that holds a period's name links to that event, not to the period: the Cretaceous–Paleogene extinction, the Cambrian explosion, the Great Oxidation Event. A boundary or a transition with no card of its own (the Permian–Triassic boundary, the Eocene–Oligocene transition) gets no link. "Late Jurassic" or "Early Cretaceous" link to the sub-period (Upper Jurassic, Lower Cretaceous), not to the period; a mention by other words ("Tyrannosaurus" for the card *Tyrannosaurus rex*, "the impact that formed the Moon") is linked like an exact title. A group's name is linked when the sentence means the time or the reign a card is about ("while dinosaurs walk the Earth", "the final age of the dinosaurs" → the Age of Dinosaurs), not when it means the animals themselves ("the largest meat-eating dinosaurs").
- When you add a card, link the mentions of it in the other descriptions too; when you write or edit a description, link what it names. `descriptionLinksData.test.ts` checks that every link points to an existing card, once per description.

### Sources of events and geological periods
- `sources` in `events.jsonc` (and in `geologicalPeriods.jsonc`) record where the scientific information comes from: pick the most complete and reliable source, whatever its language. That is often the English Wikipedia article, plus the paper (a `https://doi.org/...` URL) when a date rests on one. A source does not need to match the card's language, so English sources serve the French texts too: do not add French articles for that or flag it in reviews.
- Every event or geological period you add must come with its sources. When you change the dates, uncertainties or text of one, check again that its sources back the new version, and update them if not.
- Add a source only after opening it and checking it backs the dates and the claims of the description. When it disagrees, fix the card or leave it unsourced; never cite a page that contradicts the card.

### Images of events
- An event may have an `image` (`CardImage` in `src/lib/types/index.ts`), shown at the top of its unfolded card and credited on its own line of the sources note. Add one when it is relevant.
- Prefer real images: the thing itself (a fossil, a site, an object, a manuscript), a real observation (a telescope, a probe), or an old painting in the public domain for extinct animals. An artist's view is allowed when it shows what no real image can. No AI-generated images.
- Only images free to reuse: public domain, CC0, CC BY or CC BY-SA (`IMAGE_LICENCE` in `eventsData.test.ts`). Add one only after opening its page (usually Wikimedia Commons) and checking its licence, its author and where it comes from; when the provenance is doubtful (a photo of a closed cave, say), leave it out. `url` is that page, `author` and `licence` are written as it gives them.
- The card prints its image in two tones, from the paper to the event's ink (SVG filters in `CardImageDuotoneFilters.svelte`), and its credit says "modified", as the CC licences ask; the image enlarged on click keeps its colours. An image whose point is its colour loses it on the card.
- Files go in `static/images/events`, in WebP: `<name>.webp` 600 px wide (or less, when smaller) for the card (its size in `width` and `height`), and `<name>-large.webp` at most 1600 px, shown when the image is clicked. Use `fit: "contain"` for an image to show whole (a manuscript, a map, a tall photo) rather than cropped to the card's band.
- Wikimedia Commons limits request rates: a burst of API calls or downloads gets refused with an HTML error page instead of JSON or the file. Send a descriptive `User-Agent`, make requests one at a time with a pause of a few seconds between them, and on a refusal wait before retrying rather than repeating the call.
