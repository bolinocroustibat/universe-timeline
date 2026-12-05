import { EVENT_INK_COUNT, EVENT_INKS } from "#lib/constants/index.js"
import type { Event } from "#lib/types/index.js"

/** Ink and hatch pattern of one event, as indexes (`--ink-N`, hatch angle N). */
export type EventInkStyle = {
	ink: number
	hatch: number
}

/**
 * Picks each event's ink and hatch pattern.
 *
 * Events are taken in chronological order. The ink is the one named in the data
 * (`event.ink`), or else the next one in the cycle. The hatch pattern always follows
 * the cycle, so two neighbouring events cross-hatch where their margins overlap,
 * even when they share an ink.
 */
export function assignEventInks(
	events: readonly Pick<Event, "id" | "date" | "ink">[],
): Map<number, EventInkStyle> {
	const ordered = [...events].sort((a, b) => a.date - b.date || a.id - b.id)

	return new Map(
		ordered.map((event, index) => {
			const cycled = index % EVENT_INK_COUNT
			const named = event.ink ? EVENT_INKS.indexOf(event.ink) : -1
			return [event.id, { ink: named >= 0 ? named : cycled, hatch: cycled }]
		}),
	)
}
