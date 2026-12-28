import type { Event } from "#lib/types/index.js"

/**
 * The event a press on the die (Surprise me) flies to: drawn at random among those not
 * drawn yet in this visit, never the open one. Once all have been drawn, the bag fills
 * again. Returns the event and the ids drawn so far, or null without events to draw.
 */
export function pickSurpriseEvent(
	events: readonly Event[],
	drawnIds: ReadonlySet<number>,
	openEventId: number | null,
	random: () => number = Math.random,
): { event: Event; drawnIds: ReadonlySet<number> } | null {
	const drawable = events.filter((event) => event.id !== openEventId)
	if (drawable.length === 0) return null

	const notDrawn = drawable.filter((event) => !drawnIds.has(event.id))
	const bagIsEmpty = notDrawn.length === 0
	const bag = bagIsEmpty ? drawable : notDrawn
	const index = Math.min(bag.length - 1, Math.floor(random() * bag.length))
	const event = bag[index]

	return {
		event,
		drawnIds: new Set([...(bagIsEmpty ? [] : drawnIds), event.id]),
	}
}
