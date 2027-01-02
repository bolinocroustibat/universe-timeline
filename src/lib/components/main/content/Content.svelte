<script lang="ts">
import * as Sentry from "@sentry/sveltekit"
import { onMount, untrack } from "svelte"
import { get } from "svelte/store"
import type { TransitionConfig } from "svelte/transition"
import { fetchEvents, fetchGeologicalPeriods } from "#lib/api.js"
import CardImageDuotoneFilters from "#lib/components/main/content/events/CardImageDuotoneFilters.svelte"
import EventCard from "#lib/components/main/content/events/EventCard.svelte"
import GeologicalPeriodCard from "#lib/components/main/content/GeologicalPeriodCard.svelte"
import GeologicalPeriodUnfolded from "#lib/components/main/content/GeologicalPeriodUnfolded.svelte"
import TimelineGrid from "#lib/components/main/content/TimelineGrid.svelte"
import { STAGE_GAP_PX, TIME_CONSTANTS } from "#lib/constants/index.js"
import { contentDebug, debugEnabled } from "#lib/stores/debugStore.js"
import { displaySettings } from "#lib/stores/displayStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { surpriseRequests } from "#lib/stores/surpriseStore.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import {
	type DebugSection,
	type DebugSections,
	describeEventLayout,
	summarizeEventLayouts,
	summarizeTimelineData,
} from "#lib/utils/debugSnapshot.js"
import {
	type DescriptionLink,
	stripDescriptionLinks,
} from "#lib/utils/descriptionLinks.js"
import { unfoldEventCard } from "#lib/utils/eventCardExpansion.js"
import { isEventShownAtViewSpan } from "#lib/utils/eventImportance.js"
import { assignEventInks } from "#lib/utils/eventInks.js"
import {
	buildEventLayouts,
	sortLayoutsForPainting,
} from "#lib/utils/eventLayout.js"
import {
	type EventDateRange,
	getEventDateRange,
	isEventRangeVisible,
} from "#lib/utils/eventSpan.js"
import {
	buildGeologicalPeriodIndex,
	buildVisibleGeologicalPeriodLayouts,
	getGeologicalPeriodCardGeometry,
	getGeologicalPeriodUnfoldedGeometry,
} from "#lib/utils/geologicalPeriodLayout.js"
import { getPageTitle } from "#lib/utils/linkPreview.js"
import { formatSourcesLine } from "#lib/utils/sourcesFormat.js"
import { getClampedSpanPosition } from "#lib/utils/spanPosition.js"
import { pickSurpriseEvent } from "#lib/utils/surpriseEvent.js"
import { computeTimelineStage } from "#lib/utils/timelineStage.js"
import type { TimelineUrlCard } from "#lib/utils/timelineUrl.js"

interface Props {
	zoomLevel: number
	viewportWidth: number
	viewportYearSpan: number
	yearsPerPixel: number
	leftEdgeYear: number
	rightEdgeYear: number
	/** Event or period to open once the data has loaded (from a shared link) */
	initialSelection?: { eventId?: number; periodId?: number }
	/** The open event or period changed (null when none), once the data has loaded */
	onSelectionChange?: (selection: {
		eventId: number | null
		periodId: number | null
	}) => void
	/**
	 * Asks to centre the view on a year (the date of the card opened from a link), and
	 * for an event, to fit its dates on screen (`fit`) when the link gives no zoom
	 */
	onCenterOn?: (year: number, fit?: EventDateRange) => void
	/** Asks to fly to an event's dates, then calls `onLanded` once there */
	onFlyToEvent?: (range: EventDateRange, onLanded: () => void) => void
}

let {
	zoomLevel,
	viewportWidth,
	viewportYearSpan,
	yearsPerPixel,
	leftEdgeYear,
	rightEdgeYear,
	initialSelection,
	onSelectionChange,
	onCenterOn,
	onFlyToEvent,
}: Props = $props()

let contentElement: HTMLDivElement | undefined = $state()
let contentHeight = $state(0)

let events: Event[] = $state([])
let geologicalPeriods: GeologicalPeriod[] = $state([])
let isLoading = $state(true)

/** The open card: an event or a geological period, or none */
type Selection = { kind: "event" | "geologicalPeriod"; id: number } | null
let selection = $state<Selection>(null)
let hoveredCardEventId = $state<number | null>(null)

let loadFailed = $state(false)

// Load events and geological periods on mount. On failure, show a message instead of
// an empty timeline, and report the error to Sentry.
onMount(async () => {
	try {
		const [loadedEvents, loadedGeologicalPeriods] = await Promise.all([
			fetchEvents(),
			fetchGeologicalPeriods(),
		])

		events = loadedEvents
		geologicalPeriods = loadedGeologicalPeriods
		openInitialSelection()
	} catch (error) {
		console.error("Content: Failed to load data:", error)
		Sentry.captureException(error, { tags: { area: "data-load" } })
		loadFailed = true
	} finally {
		isLoading = false
	}
})

$effect(() => {
	if (!contentElement) return

	const observer = new ResizeObserver(() => {
		contentHeight = contentElement?.clientHeight ?? 0
	})
	observer.observe(contentElement)
	contentHeight = contentElement.clientHeight

	return () => observer.disconnect()
})

// Earliest geological period: the periods band starts there
const periodsStartYear = $derived(
	geologicalPeriods.length > 0 && $displaySettings.showGeologicalPeriods
		? Math.min(...geologicalPeriods.map((period) => period.start))
		: null,
)

// The stage's height, the periods band and the ceilings of the event piles
const stage = $derived(
	computeTimelineStage({
		contentHeight,
		periodsStartYear,
		leftEdgeYear,
		yearsPerPixel,
	}),
)

/** Ink (named in the data or cycled) and hatch pattern of every event */
const eventInkById = $derived(assignEventInks(events))

const selectedEventId = $derived(
	selection?.kind === "event" ? selection.id : null,
)
const selectedGeologicalPeriodId = $derived(
	selection?.kind === "geologicalPeriod" ? selection.id : null,
)

// On screen, and of a tier drawn at this zoom; the open event stays, whatever the zoom
const visibleEvents = $derived(
	events.filter(
		(event) =>
			isEventRangeVisible(
				getEventDateRange(event),
				leftEdgeYear,
				rightEdgeYear,
			) &&
			(event.id === selectedEventId ||
				isEventShownAtViewSpan(event, viewportYearSpan)),
	),
)

// The span before the latest zoom, for one frame: an event hidden there and shown now
// was revealed by the zoom, not panned in from an edge
let previousViewSpan = 0
let renderedViewSpan = 0
$effect.pre(() => {
	if (viewportYearSpan === renderedViewSpan) return
	previousViewSpan = renderedViewSpan
	renderedViewSpan = viewportYearSpan
	requestAnimationFrame(() => {
		previousViewSpan = renderedViewSpan
	})
})

const EVENT_FADE_MS = 220

function fadeTransition(fades: boolean): TransitionConfig {
	const reducedMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	).matches
	return {
		duration: fades && !reducedMotion ? EVENT_FADE_MS : 0,
		css: (t: number) => `opacity: ${t}`,
	}
}

/** Fades an event in when a zoom reveals its tier; one panned in appears at once */
function fadeEventIn(_node: Element, event: Event): TransitionConfig {
	return fadeTransition(
		!isEventShownAtViewSpan(event, previousViewSpan) &&
			isEventShownAtViewSpan(event, viewportYearSpan),
	)
}

/**
 * Fades an event out when it goes while its date is still on screen (a zoom hides its
 * tier, or it is no longer open); one panned out, or a part of a card that goes,
 * disappears at once.
 */
function fadeEventOut(_node: Element, event: Event): TransitionConfig {
	return fadeTransition(
		isEventRangeVisible(
			getEventDateRange(event),
			leftEdgeYear,
			rightEdgeYear,
		) && !visibleEvents.some((visible) => visible.id === event.id),
	)
}

const eventLayouts = $derived(
	buildEventLayouts({
		events: visibleEvents,
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
		viewportWidth,
		openCeiling: stage.openCeiling,
		ceilingUnderPeriods: stage.ceilingUnderPeriods,
		periodsStartX: stage.periodsStartX,
	}),
)

// Built once per data load, not on every frame while panning
const geologicalPeriodIndex = $derived(
	buildGeologicalPeriodIndex(geologicalPeriods),
)

// The selected card unfolded, and the cards it would cover pushed above it
const unfolded = $derived(
	unfoldEventCard(eventLayouts, {
		eventId: selectedEventId,
		locale: $currentLocale,
		roomHeight: stage.height,
		viewportWidth,
		openCeiling: stage.openCeiling,
		ceilingUnderPeriods: stage.ceilingUnderPeriods,
		periodsStartX: stage.periodsStartX,
	}),
)

// Highest lanes first, so lower cards are painted on top (see sortLayoutsForPainting)
const eventLayoutsForPainting = $derived(
	sortLayoutsForPainting(unfolded.layouts),
)

const visibleGeologicalPeriodLayouts = $derived(
	buildVisibleGeologicalPeriodLayouts(
		geologicalPeriodIndex,
		leftEdgeYear,
		rightEdgeYear,
	),
)

const selectedGeologicalPeriodLayout = $derived(
	selectedGeologicalPeriodId !== null
		? (visibleGeologicalPeriodLayouts.find(
				(layout) => layout.id === selectedGeologicalPeriodId,
			) ?? null)
		: null,
)

// Debug panel: what is on screen, and the geometry of the selected / hovered event
$effect(() => {
	if (!$debugEnabled) return
	const layoutById = new Map(
		unfolded.layouts.map((layout) => [layout.event.id, layout]),
	)
	const describe = (eventId: number | null): DebugSection | null => {
		const layout = eventId != null ? layoutById.get(eventId) : undefined
		if (!layout) return null
		const expanded = eventId === selectedEventId ? unfolded.expanded : null
		return describeEventLayout(layout, expanded)
	}
	const sections: DebugSections = {
		Data: summarizeTimelineData(
			events,
			geologicalPeriods,
			TIME_CONSTANTS.END_YEAR,
		),
		Events: summarizeEventLayouts(eventLayouts, events.length, stage.height),
		"Geological periods": {
			shown: $displaySettings.showGeologicalPeriods,
			visible: visibleGeologicalPeriodLayouts.length,
			selected: selectedGeologicalPeriodLayout
				? `${selectedGeologicalPeriodLayout.id} ${selectedGeologicalPeriodLayout.name.en}`
				: null,
		},
	}
	const selected = describe(selectedEventId)
	if (selected) sections["Selected event"] = selected
	const hovered =
		hoveredCardEventId !== selectedEventId ? describe(hoveredCardEventId) : null
	if (hovered) sections["Hovered event"] = hovered
	contentDebug.set(sections)
	return () => contentDebug.set({})
})

// The selected period unfolded in place: from its band's top edge, over the events below
const selectedGeologicalPeriodUnfolded = $derived.by(() => {
	const layout = selectedGeologicalPeriodLayout
	if (!layout || stage.periodsBandHeight <= 0 || viewportWidth <= 0) {
		return null
	}
	const band = getGeologicalPeriodCardGeometry({
		depth: layout.depth,
		zoneHeight: stage.periodsBandHeight,
		isSelected: true,
		hasVisibleDescendants: layout.hasVisibleDescendants,
	})
	const span = getClampedSpanPosition({
		start: layout.start,
		end: layout.end,
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
	})
	return getGeologicalPeriodUnfoldedGeometry({
		bandX: span.x,
		bandWidth: span.width,
		bandTop: STAGE_GAP_PX + stage.periodsBandHeight - band.bottom - band.height,
		bandHeight: band.height,
		viewportWidth,
		roomBottom: contentHeight - stage.bottom,
		title: layout.name[$currentLocale],
		description: stripDescriptionLinks(layout.description[$currentLocale]),
		sources: formatSourcesLine(layout.sources ?? [], $currentLocale),
	})
})

// Opens the card a shared link points to, if it exists in the data, and centres the
// view on it (Main ignores this when the link also gives a position); a period shows
// the periods band, if it was hidden
function openInitialSelection(): void {
	const { eventId, periodId } = initialSelection ?? {}
	const event = events.find((candidate) => candidate.id === eventId)
	if (event) {
		const range = getEventDateRange(event)
		selection = { kind: "event", id: event.id }
		onCenterOn?.(range.center, range)
		return
	}
	const period = geologicalPeriods.find(
		(candidate) => candidate.id === periodId,
	)
	if (period) {
		$displaySettings.showGeologicalPeriods = true
		selection = { kind: "geologicalPeriod", id: period.id }
		onCenterOn?.((period.start + period.end) / 2)
	}
}

// Hiding the geological periods closes the open one, rather than leaving it to reappear
// when they are shown again
$effect(() => {
	if (
		!$displaySettings.showGeologicalPeriods &&
		selectedGeologicalPeriodId !== null
	) {
		deselectCards()
	}
})

// The tab's title names the open card, as the URL does
const openCardName = $derived(
	(selectedEventId !== null
		? events.find((event) => event.id === selectedEventId)?.name
		: selectedGeologicalPeriodId !== null
			? geologicalPeriods.find(
					(period) => period.id === selectedGeologicalPeriodId,
				)?.name
			: undefined)?.[$currentLocale] ?? null,
)

// Report the open card to Main (for the URL), once the data has loaded
$effect(() => {
	if (isLoading) return
	onSelectionChange?.({
		eventId: selectedEventId,
		periodId: selectedGeologicalPeriodId,
	})
})

// Surprise me: each new press on the die (one made while loading waits for the data)
// closes the open card, draws an event not drawn yet and flies to it, where its card
// unfolds
let handledSurpriseRequest = get(surpriseRequests)
let drawnSurpriseIds: ReadonlySet<number> = new Set()
$effect(() => {
	const request = $surpriseRequests
	if (request === handledSurpriseRequest || isLoading) return
	handledSurpriseRequest = request
	untrack(flyToSurpriseEvent)
})

function flyToSurpriseEvent(): void {
	const picked = pickSurpriseEvent(events, drawnSurpriseIds, selectedEventId)
	if (!picked) return
	drawnSurpriseIds = picked.drawnIds
	const { event } = picked
	deselectCards()
	onFlyToEvent?.(getEventDateRange(event), () => {
		selection = { kind: "event", id: event.id }
	})
}

// A link in a description: closes the open card, flies to the linked one and opens it
// (a period shows the periods band first, if it was hidden)
function openLinkedCard(link: DescriptionLink): void {
	if (link.kind === "event") {
		const event = events.find((candidate) => candidate.id === link.id)
		if (!event) return
		deselectCards()
		onFlyToEvent?.(getEventDateRange(event), () => {
			selection = { kind: "event", id: event.id }
		})
		return
	}
	const period = geologicalPeriods.find((candidate) => candidate.id === link.id)
	if (!period) return
	deselectCards()
	$displaySettings.showGeologicalPeriods = true
	const range = {
		start: period.start,
		end: period.end,
		center: (period.start + period.end) / 2,
	}
	onFlyToEvent?.(range, () => {
		selection = { kind: "geologicalPeriod", id: period.id }
	})
}

// Clicking the selected card again puts it back in the pile
function handleEventClick(eventId: number) {
	if (selectedEventId === eventId) {
		deselectCards()
		return
	}
	selection = { kind: "event", id: eventId }
}

function handleEventHover(eventId: number | null) {
	hoveredCardEventId = eventId
}

function handleGeologicalPeriodClick(geologicalPeriodId: number) {
	selection = { kind: "geologicalPeriod", id: geologicalPeriodId }
}

export function deselectCards() {
	selection = null
}

/** Opens the card of a history entry (Back, Forward), or none, where the view is */
export function showCard({ eventId, periodId }: TimelineUrlCard): void {
	if (eventId !== null) selection = { kind: "event", id: eventId }
	else if (periodId !== null)
		selection = { kind: "geologicalPeriod", id: periodId }
	else selection = null
}

const messages = {
	en: {
		loading: "Loading...",
		loadFailed:
			"The timeline's data could not be loaded. Please reload the page.",
	},
	fr: {
		loading: "Chargement...",
		loadFailed:
			"Les données de la frise n'ont pas pu être chargées. Rechargez la page.",
	},
}
</script>

<svelte:head>
	{#if !isLoading}
		<title>{getPageTitle(openCardName, $currentLocale)}</title>
	{/if}
</svelte:head>

<div
	bind:this={contentElement}
	class="w-full flex-1 bg-background overflow-hidden relative text-xs"
>
	<CardImageDuotoneFilters />

	<TimelineGrid
		{zoomLevel}
		{viewportWidth}
		{viewportYearSpan}
		{yearsPerPixel}
		{leftEdgeYear}
		{rightEdgeYear}
	/>

	{#if isLoading}
		<div
			class="absolute inset-x-0 top-0 flex items-center justify-center"
			style="bottom: {stage.bottom}px"
		>
			<div class="font-serif italic text-sm text-muted">{messages[$currentLocale].loading}</div>
		</div>
	{:else if loadFailed}
		<div
			class="absolute inset-x-0 top-0 flex items-center justify-center"
			style="bottom: {stage.bottom}px"
			role="alert"
		>
			<div class="font-serif italic text-sm text-muted">{messages[$currentLocale].loadFailed}</div>
		</div>
	{:else}
		<!-- The stage: event cards over its whole height, the periods band hanging at its
		     top (full width so its cards keep their X; only the cards take clicks) -->
		<div
			class="absolute inset-x-0"
			style="top: {STAGE_GAP_PX}px; bottom: {stage.bottom}px"
		>
			{#if stage.periodsBandHeight > 0}
				<div
					class="pointer-events-none absolute inset-x-0 top-0 overflow-hidden"
					style="height: {stage.periodsBandHeight}px"
				>
					{#each visibleGeologicalPeriodLayouts as layout (layout.id)}
						<GeologicalPeriodCard
							{layout}
							zoneHeight={stage.periodsBandHeight}
							{leftEdgeYear}
							{rightEdgeYear}
							{yearsPerPixel}
							isTopCard={selectedGeologicalPeriodId === layout.id}
							onCardClick={handleGeologicalPeriodClick}
						/>
					{/each}
				</div>
			{/if}

			{#each eventLayoutsForPainting as layout (layout.event.id)}
				<EventCard
					{layout}
					ink={eventInkById.get(layout.event.id)?.ink ?? 0}
					hatch={eventInkById.get(layout.event.id)?.hatch ?? 0}
					expandedGeometry={selectedEventId === layout.event.id
						? unfolded.expanded
						: null}
					{viewportWidth}
					isSelected={selectedEventId === layout.event.id}
					isDimmed={selectedEventId !== null &&
						selectedEventId !== layout.event.id}
					isHovered={hoveredCardEventId === layout.event.id}
					onCardClick={handleEventClick}
					onCardHover={handleEventHover}
					onLinkClick={openLinkedCard}
					fadeIn={fadeEventIn}
					fadeOut={fadeEventOut}
				/>
			{/each}
		</div>

		{#if selectedGeologicalPeriodLayout && selectedGeologicalPeriodUnfolded && $displaySettings.showGeologicalPeriods}
			<GeologicalPeriodUnfolded
				layout={selectedGeologicalPeriodLayout}
				geometry={selectedGeologicalPeriodUnfolded}
				onClose={deselectCards}
				onLinkClick={openLinkedCard}
			/>
		{/if}
	{/if}
</div>
