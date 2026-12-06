<script lang="ts">
import * as Sentry from "@sentry/sveltekit"
import { onMount } from "svelte"
import { fetchEvents, fetchGeologicalPeriods } from "#lib/api.js"
import EventCard from "#lib/components/main/content/events/EventCard.svelte"
import GeologicalPeriodCard from "#lib/components/main/content/GeologicalPeriodCard.svelte"
import GeologicalPeriodUnfolded from "#lib/components/main/content/GeologicalPeriodUnfolded.svelte"
import TimelineGrid from "#lib/components/main/content/TimelineGrid.svelte"
import {
	EVENTS_ZONE_AXIS_PX,
	GEOLOGICAL_PERIODS_ZONE_HEIGHT_RATIO,
	TIMELINE_AXIS_BOTTOM_PX,
} from "#lib/constants/index.js"
import { contentDebug, debugEnabled } from "#lib/stores/debugStore.js"
import { displaySettings } from "#lib/stores/displayStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import {
	type DebugSection,
	type DebugSections,
	describeEventLayout,
	summarizeEventLayouts,
} from "#lib/utils/debugSnapshot.js"
import { getExpandedEventCardGeometry } from "#lib/utils/eventCardExpansion.js"
import { assignEventInks } from "#lib/utils/eventInks.js"
import {
	buildEventLayouts,
	sortLayoutsForPainting,
} from "#lib/utils/eventLayout.js"
import { getEventDateRange, isEventRangeVisible } from "#lib/utils/eventSpan.js"
import {
	buildGeologicalPeriodIndex,
	buildVisibleGeologicalPeriodLayouts,
	getGeologicalPeriodCardGeometry,
	getGeologicalPeriodUnfoldedGeometry,
} from "#lib/utils/geologicalPeriodLayout.js"
import { getClampedSpanPosition } from "#lib/utils/spanPosition.js"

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
	/** Asks to centre the view on a year (the date of the card opened from a link) */
	onCenterOn?: (year: number) => void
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
}: Props = $props()

let contentElement: HTMLDivElement | undefined = $state()
let geologicalPeriodsZoneElement: HTMLDivElement | undefined = $state()
let eventsZoneElement: HTMLDivElement | undefined = $state()
let geologicalPeriodsZoneHeight = $state(0)
let eventsZoneHeight = $state(0)
let contentHeight = $state(0)

let events: Event[] = $state([])
let geologicalPeriods: GeologicalPeriod[] = $state([])
let isLoading = $state(true)

let topCardType = $state<"event" | "geologicalPeriod" | null>(null)
let topCardEventId = $state<number | null>(null)
let topCardGeologicalPeriodId = $state<number | null>(null)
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
	if (!geologicalPeriodsZoneElement) return

	const observer = new ResizeObserver(() => {
		geologicalPeriodsZoneHeight =
			geologicalPeriodsZoneElement?.clientHeight ?? 0
	})
	observer.observe(geologicalPeriodsZoneElement)
	geologicalPeriodsZoneHeight = geologicalPeriodsZoneElement.clientHeight

	return () => observer.disconnect()
})

$effect(() => {
	if (!eventsZoneElement) return

	const observer = new ResizeObserver(() => {
		eventsZoneHeight = eventsZoneElement?.clientHeight ?? 0
	})
	observer.observe(eventsZoneElement)
	eventsZoneHeight = eventsZoneElement.clientHeight

	return () => observer.disconnect()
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

// The zones stop just under the time axis, so talons end exactly on it
const zonesBottomPx = TIMELINE_AXIS_BOTTOM_PX - EVENTS_ZONE_AXIS_PX
/**
 * Gap above the geological periods band (from the top of the content area) and,
 * symmetrically, between that band and the events below it, so even a full pile of
 * events never touches the periods (px).
 */
const ZONE_GAP_PX = 16

/**
 * Room above the events zone floor, up to the top of the zones: an unfolded event
 * card may grow over the geological periods band, not just within the events zone.
 */
const eventExpansionRoomPx = $derived(
	Math.max(0, contentHeight - zonesBottomPx - ZONE_GAP_PX),
)

/** Ink (named in the data or cycled) and hatch pattern of every event */
const eventInkById = $derived(assignEventInks(events))

const selectedEventId = $derived(
	topCardType === "event" ? topCardEventId : null,
)

const visibleEvents = $derived(
	events.filter((event) =>
		isEventRangeVisible(getEventDateRange(event), leftEdgeYear, rightEdgeYear),
	),
)

const eventLayouts = $derived(
	buildEventLayouts({
		events: visibleEvents,
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
		viewportWidth,
		zoneHeight: eventsZoneHeight,
	}),
)

// Built once per data load, not on every frame while panning
const geologicalPeriodIndex = $derived(
	buildGeologicalPeriodIndex(geologicalPeriods),
)

// Highest lanes first, so lower cards are painted on top (see sortLayoutsForPainting)
const eventLayoutsForPainting = $derived(sortLayoutsForPainting(eventLayouts))

const visibleGeologicalPeriodLayouts = $derived(
	buildVisibleGeologicalPeriodLayouts(
		geologicalPeriodIndex,
		leftEdgeYear,
		rightEdgeYear,
	),
)

const selectedGeologicalPeriodLayout = $derived(
	topCardType === "geologicalPeriod" && topCardGeologicalPeriodId != null
		? (visibleGeologicalPeriodLayouts.find(
				(layout) => layout.id === topCardGeologicalPeriodId,
			) ?? null)
		: null,
)

// Debug panel: what is on screen, and the geometry of the selected / hovered event
$effect(() => {
	if (!$debugEnabled) return
	const layoutById = new Map(
		eventLayouts.map((layout) => [layout.event.id, layout]),
	)
	const describe = (eventId: number | null): DebugSection | null => {
		const layout = eventId != null ? layoutById.get(eventId) : undefined
		if (!layout) return null
		const description = layout.event.description[$currentLocale]
		const expanded =
			eventId === selectedEventId && description && eventExpansionRoomPx > 0
				? getExpandedEventCardGeometry({
						cardX: layout.card.x,
						cardWidth: layout.card.width,
						isInterval: layout.shape === "interval",
						talonX: layout.dateMarkerX,
						bottom: layout.bottom,
						hasHill: layout.hill !== null,
						roomHeight: eventExpansionRoomPx,
						viewportWidth,
						title: layout.event.name[$currentLocale],
						description,
					})
				: null
		return describeEventLayout(layout, expanded)
	}
	const sections: DebugSections = {
		Events: summarizeEventLayouts(
			eventLayouts,
			events.length,
			eventsZoneHeight,
		),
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
	if (!layout || geologicalPeriodsZoneHeight <= 0 || viewportWidth <= 0) {
		return null
	}
	const band = getGeologicalPeriodCardGeometry({
		depth: layout.depth,
		zoneHeight: geologicalPeriodsZoneHeight,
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
		bandTop:
			ZONE_GAP_PX + geologicalPeriodsZoneHeight - band.bottom - band.height,
		bandHeight: band.height,
		viewportWidth,
		roomBottom: contentHeight - zonesBottomPx,
		title: layout.name[$currentLocale],
		description: layout.description[$currentLocale],
	})
})

// Opens the card a shared link points to, if it exists in the data, and centres the
// view on it (Main ignores this when the link also gives a position)
function openInitialSelection(): void {
	const { eventId, periodId } = initialSelection ?? {}
	const event = events.find((candidate) => candidate.id === eventId)
	if (event) {
		topCardType = "event"
		topCardEventId = event.id
		onCenterOn?.(getEventDateRange(event).center)
		return
	}
	const period = geologicalPeriods.find(
		(candidate) => candidate.id === periodId,
	)
	if (period && $displaySettings.showGeologicalPeriods) {
		topCardType = "geologicalPeriod"
		topCardGeologicalPeriodId = period.id
		onCenterOn?.((period.start + period.end) / 2)
	}
}

// Report the open card to Main (for the URL), once the data has loaded
$effect(() => {
	if (isLoading) return
	onSelectionChange?.({
		eventId: selectedEventId,
		periodId:
			topCardType === "geologicalPeriod" ? topCardGeologicalPeriodId : null,
	})
})

// Clicking the selected card again puts it back in the pile
function handleEventClick(eventId: number) {
	if (topCardType === "event" && topCardEventId === eventId) {
		deselectCards()
		return
	}
	topCardType = "event"
	topCardEventId = eventId
}

function handleEventHover(eventId: number | null) {
	hoveredCardEventId = eventId
}

function handleGeologicalPeriodClick(geologicalPeriodId: number) {
	topCardType = "geologicalPeriod"
	topCardGeologicalPeriodId = geologicalPeriodId
}

export function deselectCards() {
	topCardType = null
	topCardEventId = null
	topCardGeologicalPeriodId = null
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

<div
	bind:this={contentElement}
	class="w-full flex-1 bg-background overflow-hidden relative text-xs"
>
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
			style="bottom: {zonesBottomPx}px"
		>
			<div class="font-serif italic text-sm text-muted">{messages[$currentLocale].loading}</div>
		</div>
	{:else if loadFailed}
		<div
			class="absolute inset-x-0 top-0 flex items-center justify-center"
			style="bottom: {zonesBottomPx}px"
			role="alert"
		>
			<div class="font-serif italic text-sm text-muted">{messages[$currentLocale].loadFailed}</div>
		</div>
	{:else}
		<div
			class="absolute inset-x-0 flex flex-col"
			style="top: {ZONE_GAP_PX}px; bottom: {zonesBottomPx}px"
		>
			{#if $displaySettings.showGeologicalPeriods}
				<div
					bind:this={geologicalPeriodsZoneElement}
					class="relative w-full overflow-hidden"
					style="flex: 0 0 {GEOLOGICAL_PERIODS_ZONE_HEIGHT_RATIO * 100}%; margin-bottom: {ZONE_GAP_PX}px"
				>
					{#each visibleGeologicalPeriodLayouts as layout (layout.id)}
						<GeologicalPeriodCard
							{layout}
							zoneHeight={geologicalPeriodsZoneHeight}
							{leftEdgeYear}
							{rightEdgeYear}
							{yearsPerPixel}
							isTopCard={topCardType === "geologicalPeriod" &&
								topCardGeologicalPeriodId === layout.id}
							onCardClick={handleGeologicalPeriodClick}
						/>
					{/each}
				</div>
			{/if}

			<div
				bind:this={eventsZoneElement}
				class="relative min-h-0 w-full flex-1"
			>
				<div class="absolute inset-0">
					{#each eventLayoutsForPainting as layout (layout.event.id)}
						<EventCard
							{layout}
							ink={eventInkById.get(layout.event.id)?.ink ?? 0}
							hatch={eventInkById.get(layout.event.id)?.hatch ?? 0}
							roomHeight={eventExpansionRoomPx}
							{viewportWidth}
							isTopCard={selectedEventId === layout.event.id}
							isDimmed={selectedEventId !== null &&
								selectedEventId !== layout.event.id}
							isHovered={hoveredCardEventId === layout.event.id}
							onCardClick={handleEventClick}
							onCardHover={handleEventHover}
						/>
					{/each}
				</div>
			</div>
		</div>

		{#if selectedGeologicalPeriodLayout && selectedGeologicalPeriodUnfolded && $displaySettings.showGeologicalPeriods}
			<GeologicalPeriodUnfolded
				layout={selectedGeologicalPeriodLayout}
				geometry={selectedGeologicalPeriodUnfolded}
				onClose={deselectCards}
			/>
		{/if}
	{/if}
</div>
