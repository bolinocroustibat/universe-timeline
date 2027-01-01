import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import type { LocalizedText } from "#lib/types/index.js"
import {
	parseDescriptionLinks,
	stripDescriptionLinks,
} from "#lib/utils/descriptionLinks.js"
import { parseJsonc } from "#lib/utils/jsonc.js"

// Checks the links written in the descriptions of static/events.jsonc and
// static/geologicalPeriods.jsonc (see descriptionLinks.ts): each one points to a card
// that exists, never to its own, and no markup is left half written.
type Card = { id: number; description: LocalizedText }

const read = (file: string): Card[] =>
	parseJsonc<Card[]>(
		readFileSync(new URL(`../../../static/${file}`, import.meta.url), "utf8"),
	)
const cards = {
	event: read("events.jsonc"),
	period: read("geologicalPeriods.jsonc"),
}
const ids = {
	event: new Set(cards.event.map((card) => card.id)),
	period: new Set(cards.period.map((card) => card.id)),
}
const descriptions = (["event", "period"] as const).flatMap((kind) =>
	cards[kind].flatMap((card) =>
		(["en", "fr"] as const).map((locale) => ({
			where: `${kind} ${card.id} (${locale})`,
			kind,
			id: card.id,
			text: card.description[locale],
		})),
	),
)

describe("links in descriptions", () => {
	test("point to an existing card, never to their own", () => {
		const wrong = descriptions.flatMap(({ where, kind, id, text }) =>
			parseDescriptionLinks(text)
				.flatMap((segment) => (segment.link ? [segment.link] : []))
				.filter(
					(link) =>
						!ids[link.kind].has(link.id) ||
						(link.kind === kind && link.id === id),
				)
				.map((link) => `${where} → ${link.kind} ${link.id}`),
		)
		expect(wrong).toEqual([])
	})

	test("link each card once per description, on its first mention", () => {
		const repeated = descriptions.flatMap(({ where, text }) => {
			const targets = parseDescriptionLinks(text).flatMap((segment) =>
				segment.link ? [`${segment.link.kind} ${segment.link.id}`] : [],
			)
			return targets
				.filter((target, index) => targets.indexOf(target) !== index)
				.map((target) => `${where} → ${target}`)
		})
		expect(repeated).toEqual([])
	})

	test("leave no markup half written", () => {
		const broken = descriptions
			.filter(({ text }) => /[[\]]|\]\(/.test(stripDescriptionLinks(text)))
			.map(({ where }) => where)
		expect(broken).toEqual([])
	})
})
