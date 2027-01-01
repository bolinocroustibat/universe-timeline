/**
 * Links written in a description to another card, around the words that name it:
 * `[Cretaceous](period:12)`, `[Big Bang](event:1)`. Written by hand in the data files, so
 * the text reads the same with or without them.
 */
export type DescriptionLink = { kind: "event" | "period"; id: number }

/** A run of a description's text, linked to a card or not */
export type DescriptionSegment = { text: string; link: DescriptionLink | null }

const LINK_PATTERN = /\[([^[\]]+)\]\((event|period):(\d+)\)/g

/** Splits a description into its plain runs and its links, in order */
export function parseDescriptionLinks(text: string): DescriptionSegment[] {
	const segments: DescriptionSegment[] = []
	let last = 0
	for (const match of text.matchAll(LINK_PATTERN)) {
		if (match.index > last) {
			segments.push({ text: text.slice(last, match.index), link: null })
		}
		segments.push({
			text: match[1],
			link: { kind: match[2] as DescriptionLink["kind"], id: Number(match[3]) },
		})
		last = match.index + match[0].length
	}
	if (last < text.length) segments.push({ text: text.slice(last), link: null })
	return segments
}

/** The description as it reads, without its links' markup (to measure or quote it) */
export function stripDescriptionLinks(text: string): string {
	return text.replace(LINK_PATTERN, "$1")
}
