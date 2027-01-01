import {
	EVENT_CARD_HEIGHT,
	EVENT_IMPORTANCES,
	EVENT_LANE_PEEK_GAP_PX,
} from "#lib/constants/index.js"
import type { Event, GeologicalPeriod } from "#lib/types/index.js"
import { parseDescriptionLinks } from "#lib/utils/descriptionLinks.js"
import type { ExpandedEventCardGeometry } from "#lib/utils/eventCardExpansion.js"
import type { EventLayout } from "#lib/utils/eventLayout.js"
import { isLastingEvent } from "#lib/utils/eventSpan.js"

/**
 * Plain values shown in the debug panel and copied as JSON by its "Copy state"
 * button, so a layout problem can be described with exact numbers.
 */
export type DebugValue = string | number | boolean | null
export type DebugSection = Record<string, DebugValue>
export type DebugSections = Record<string, DebugSection>

/** Rounds a pixel or year value for display (1 decimal by default). */
export function roundForDebug(value: number, decimals: number = 1): number {
	const factor = 10 ** decimals
	return Math.round(value * factor) / factor
}

/** Median of a list of numbers, or null when it is empty. */
function median(values: number[]): number | null {
	if (values.length === 0) return null
	const sorted = [...values].sort((x, y) => x - y)
	const middle = Math.floor(sorted.length / 2)
	return sorted.length % 2 === 1
		? sorted[middle]
		: (sorted[middle - 1] + sorted[middle]) / 2
}

/**
 * What the timeline holds: its events and geological periods, by tier and shape, with
 * their images, their links to one another, their sources, and how wide their margins
 * are next to their age (the half-margin of a date, or of a start, over its age today).
 */
export function summarizeTimelineData(
	events: Event[],
	periods: GeologicalPeriod[],
	currentYear: number,
): DebugSection {
	const illustrated = events.filter((event) => event.image).length
	const byTier = (count: (tierEvents: Event[]) => string): string =>
		EVENT_IMPORTANCES.map((tier) =>
			count(events.filter((event) => event.importance === tier)),
		).join(" ")
	const lasting = events.filter(isLastingEvent).length

	const linked = new Set<string>()
	let links = 0
	for (const card of [...events, ...periods]) {
		for (const segment of parseDescriptionLinks(card.description.en)) {
			if (!segment.link) continue
			links++
			linked.add(`${segment.link.kind}:${segment.link.id}`)
		}
	}
	const neverLinked =
		events.filter((event) => !linked.has(`event:${event.id}`)).length +
		periods.filter((period) => !linked.has(`period:${period.id}`)).length

	const sources = events.flatMap((event) => event.sources ?? [])
	const relativeMargins = events.flatMap((event) => {
		const [date, margin] = isLastingEvent(event)
			? [event.startDate, event.startUncertainty]
			: [event.date, event.dateUncertainty]
		const age = currentYear - date
		return margin !== null && age > 0 ? [margin / 2 / age] : []
	})
	const medianMargin = median(relativeMargins)

	return {
		events: events.length,
		periods: periods.length,
		// Tiers 1 to 4, in order
		eventsByTier: byTier((tierEvents) => String(tierEvents.length)),
		pointEvents: events.length - lasting,
		lastingEvents: lasting,
		illustratedEvents: illustrated,
		illustratedPercent:
			events.length > 0
				? roundForDebug((100 * illustrated) / events.length)
				: null,
		illustratedByTier: byTier((tierEvents) =>
			tierEvents.length > 0
				? `${Math.round((100 * tierEvents.filter((event) => event.image).length) / tierEvents.length)}%`
				: "—",
		),
		descriptionLinks: links,
		cardsNeverLinked: neverLinked,
		sourcesPerEvent:
			events.length > 0
				? roundForDebug(sources.length / events.length, 2)
				: null,
		eventsWithDoi: events.filter((event) =>
			(event.sources ?? []).some((source) =>
				source.url.startsWith("https://doi.org/"),
			),
		).length,
		medianRelativeMarginPercent:
			medianMargin === null ? null : roundForDebug(100 * medianMargin, 2),
	}
}

/** Counts of the events on screen, and whether their pile had to be squeezed. */
export function summarizeEventLayouts(
	layouts: EventLayout[],
	totalEvents: number,
	stageHeight: number,
): DebugSection {
	const naturalStep = EVENT_CARD_HEIGHT + EVENT_LANE_PEEK_GAP_PX
	const overlap = (a: EventLayout, b: EventLayout): boolean =>
		a.collisionLeft < b.collisionRight && b.collisionLeft < a.collisionRight
	// Squeezed: a card sits closer above the one under it than the natural lane step
	const compressed = layouts.some((upper) =>
		layouts.some(
			(lower) =>
				upper.lane === lower.lane + 1 &&
				overlap(upper, lower) &&
				upper.bottom - lower.bottom < naturalStep - 0.5,
		),
	)
	const lanes = layouts.reduce(
		(max, layout) => Math.max(max, layout.lane + 1),
		0,
	)

	return {
		total: totalEvents,
		visible: layouts.length,
		lanes,
		stageHeightPx: roundForDebug(stageHeight),
		pileCompressed: compressed,
	}
}

/** One event's data and geometry, folded and (when open) unfolded. */
export function describeEventLayout(
	layout: EventLayout,
	expanded: ExpandedEventCardGeometry | null,
): DebugSection {
	const { event } = layout
	const dates: DebugSection = isLastingEvent(event)
		? {
				startDate: event.startDate,
				startUncertainty: event.startUncertainty,
				endDate: event.endDate,
				endUncertainty: event.endUncertainty,
			}
		: { date: event.date, dateUncertainty: event.dateUncertainty }

	return {
		id: event.id,
		name: event.name.en,
		...dates,
		shape: layout.shape,
		lane: layout.lane,
		talonX: roundForDebug(layout.dateMarkerX, 2),
		cardX: roundForDebug(layout.card.x, 2),
		cardWidth: roundForDebug(layout.card.width, 2),
		cardBottom: roundForDebug(layout.bottom),
		hillX0: layout.hill ? roundForDebug(layout.hill.x0) : null,
		hillX1: layout.hill ? roundForDebug(layout.hill.x1) : null,
		unfoldedX: expanded ? roundForDebug(expanded.x, 2) : null,
		unfoldedWidth: expanded ? roundForDebug(expanded.width, 2) : null,
		unfoldedHeight: expanded ? roundForDebug(expanded.height) : null,
		unfoldedBottom: expanded ? roundForDebug(expanded.bottom) : null,
		unfoldedDirection: expanded ? expanded.direction : null,
		unfoldedScrolls: expanded ? expanded.scrolls : null,
	}
}
