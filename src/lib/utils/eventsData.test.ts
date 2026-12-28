import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import { EVENT_IMPORTANCES, EVENT_INKS } from "#lib/constants/index.js"
import type { EventImportance, EventInk } from "#lib/types/index.js"
import { parseJsonc } from "#lib/utils/jsonc.js"

// Checks static/events.jsonc as edited by hand: each event has exactly one of the two
// shapes, an importance, a known ink, non-negative uncertainties and an end after its start.
type RawEvent = Record<string, unknown> & { id: number }

const events = parseJsonc<RawEvent[]>(
	readFileSync(
		new URL("../../../static/events.jsonc", import.meta.url),
		"utf8",
	),
)

const POINT_KEYS = ["date", "dateUncertainty"]
const LASTING_KEYS = [
	"startDate",
	"startUncertainty",
	"endDate",
	"endUncertainty",
]

// Licences a card image may have: free to reuse, credit at most (see AGENTS.md)
const IMAGE_LICENCE = /^(public domain|CC0|CC BY(-SA)? \d\.\d( IGO| UK| ES)?)$/

const isUncertainty = (value: unknown): boolean =>
	value === null || (typeof value === "number" && value >= 0)

describe("static/events.jsonc", () => {
	test("ids are unique", () => {
		const ids = events.map((event) => event.id)
		expect(new Set(ids).size).toBe(ids.length)
	})

	test("each image file and each image page belongs to one event", () => {
		const images = events.flatMap((event) =>
			"image" in event ? [event.image as Record<string, unknown>] : [],
		)
		for (const key of ["file", "url"]) {
			const values = images.map((image) => image[key])
			expect(new Set(values).size).toBe(values.length)
		}
	})

	for (const event of events) {
		const label = `event ${event.id}`

		test(`${label} is either a single date or a lasting event`, () => {
			const isPoint = "date" in event
			const isLasting = "startDate" in event
			expect(isPoint !== isLasting).toBe(true)

			const own = isPoint ? POINT_KEYS : LASTING_KEYS
			const other = isPoint ? LASTING_KEYS : POINT_KEYS
			for (const key of own) expect(key in event).toBe(true)
			for (const key of other) expect(key in event).toBe(false)

			if (isPoint) {
				expect(typeof event.date).toBe("number")
				expect(isUncertainty(event.dateUncertainty)).toBe(true)
				// An age's margin is shown instead of the date's, never with it
				if ("ageUncertainty" in event) {
					expect(event.ageUncertainty as number).toBeGreaterThan(0)
					expect(event.dateUncertainty || 0).toBe(0)
				}
			} else {
				expect(typeof event.startDate).toBe("number")
				expect(typeof event.endDate).toBe("number")
				expect(event.endDate as number).toBeGreaterThan(
					event.startDate as number,
				)
				expect(isUncertainty(event.startUncertainty)).toBe(true)
				expect(isUncertainty(event.endUncertainty)).toBe(true)
				expect("ageUncertainty" in event).toBe(false)
			}
		})

		test(`${label} has texts in both locales`, () => {
			for (const key of ["name", "description"]) {
				const text = event[key] as Record<string, unknown> | undefined
				expect(typeof text?.en === "string" && text.en.trim() !== "").toBe(true)
				expect(typeof text?.fr === "string" && text.fr.trim() !== "").toBe(true)
			}
		})

		test(`${label} has a known ink, if any`, () => {
			if ("ink" in event) {
				expect(EVENT_INKS).toContain(event.ink as EventInk)
			}
		})

		test(`${label} has well-formed sources, if any`, () => {
			if (!("sources" in event)) return
			const sources = event.sources as Record<string, unknown>[]
			expect(Array.isArray(sources) && sources.length > 0).toBe(true)
			for (const source of sources) {
				expect(Object.keys(source).sort()).toEqual(["label", "url"])
				expect(
					typeof source.label === "string" && source.label.trim() !== "",
				).toBe(true)
				expect(new URL(source.url as string).protocol).toBe("https:")
			}
		})

		test(`${label} has a well-formed image, if any, with its two files`, () => {
			if (!("image" in event)) return
			const image = event.image as Record<string, unknown>
			const keys = [
				"alt",
				"author",
				"file",
				"height",
				"licence",
				"url",
				"width",
			]
			expect(Object.keys(image).sort()).toEqual(
				"fit" in image ? [...keys, "fit"].sort() : keys,
			)
			if ("fit" in image) expect(image.fit).toBe("contain")
			expect(image.file).toMatch(/^[a-z0-9-]+\.webp$/)
			for (const file of [
				image.file as string,
				(image.file as string).replace(/\.webp$/, "-large.webp"),
			]) {
				expect(
					existsSync(
						new URL(`../../../static/images/events/${file}`, import.meta.url),
					),
				).toBe(true)
			}
			expect(Number.isInteger(image.width) && (image.width as number) > 0).toBe(
				true,
			)
			expect(
				Number.isInteger(image.height) && (image.height as number) > 0,
			).toBe(true)
			const alt = image.alt as Record<string, unknown>
			expect(typeof alt?.en === "string" && alt.en.trim() !== "").toBe(true)
			expect(typeof alt?.fr === "string" && alt.fr.trim() !== "").toBe(true)
			expect(
				typeof image.author === "string" && image.author.trim() !== "",
			).toBe(true)
			expect(image.licence).toMatch(IMAGE_LICENCE)
			expect(new URL(image.url as string).protocol).toBe("https:")
		})

		test(`${label} has a known importance`, () => {
			expect(EVENT_IMPORTANCES).toContain(event.importance as EventImportance)
		})
	}
})
