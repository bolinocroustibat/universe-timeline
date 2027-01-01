import { describe, expect, test } from "bun:test"
import type { LastingEvent, PointEvent } from "#lib/types/index.js"
import { formatEventDate } from "#lib/utils/eventDateFormat.js"

const text = { en: "", fr: "" }
const point: PointEvent = {
	id: 1,
	importance: 1,
	date: -66_000_000,
	dateUncertainty: 100_000,
	name: text,
	description: text,
}

describe("formatEventDate", () => {
	test("a single date keeps its margin apart", () => {
		expect(formatEventDate(point, "en")).toEqual({
			date: "66 million BCE",
			margin: " ± 50,000",
		})
	})

	test("a date without margin shows its age's, else none", () => {
		const bigBang = {
			...point,
			date: -13_787_000_000,
			dateUncertainty: 0,
			ageUncertainty: 40_000_000,
		}
		expect(formatEventDate(bigBang, "fr")).toEqual({
			date: "13,787 milliards av. J.-C.",
			margin: " ± 20 millions",
		})
		expect(
			formatEventDate({ ...point, dateUncertainty: null }, "en").margin,
		).toBe("")
	})

	test("a lasting event reads start – end, ≈ marking an uncertain bound", () => {
		const lasting: LastingEvent = {
			id: 2,
			importance: 1,
			startDate: -66_000_000,
			startUncertainty: 100_000,
			endDate: -56_000_000,
			endUncertainty: null,
			name: text,
			description: text,
		}
		expect(formatEventDate(lasting, "en")).toEqual({
			date: "≈ 66 – 56 million BCE",
			margin: "",
		})
	})
})
