import { describe, expect, test } from "bun:test"
import {
	formatEventSourceLabel,
	formatSourcesLine,
} from "#lib/utils/sourcesFormat.js"

describe("formatEventSourceLabel", () => {
	test("names a Wikipedia article in brackets, in the card's language", () => {
		expect(formatEventSourceLabel("Wikipedia: Local Bubble", "fr")).toBe(
			"Wikipédia (Local Bubble)",
		)
		expect(formatEventSourceLabel("Wikipedia: Local Bubble", "en")).toBe(
			"Wikipedia (Local Bubble)",
		)
	})

	test("leaves a paper as it is", () => {
		expect(formatEventSourceLabel("Wallner et al. 2016, Nature", "fr")).toBe(
			"Wallner et al. 2016, Nature",
		)
	})
})

describe("formatSourcesLine", () => {
	test("reads as the card's footnote, in its language", () => {
		const sources = [
			{ label: "Wikipedia: Local Bubble" },
			{ label: "Wallner et al. 2016, Nature" },
		]
		expect(formatSourcesLine(sources, "fr")).toBe(
			"Sources : Wikipédia (Local Bubble) · Wallner et al. 2016, Nature",
		)
		expect(formatSourcesLine(sources, "en")).toBe(
			"Sources: Wikipedia (Local Bubble) · Wallner et al. 2016, Nature",
		)
		expect(formatSourcesLine([], "en")).toBe("")
	})
})
