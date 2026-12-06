import {
	EVENT_CARD_HEIGHT,
	EVENT_LANE_PEEK_GAP_PX,
} from "#lib/constants/index.js"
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
		resting: layout.resting,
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
