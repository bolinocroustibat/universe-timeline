import { describe, expect, test } from "bun:test"
import {
	parseDescriptionLinks,
	stripDescriptionLinks,
} from "#lib/utils/descriptionLinks.js"

const text =
	"Born in the [Cretaceous](period:12), long after the [Big Bang](event:1)."

describe("parseDescriptionLinks", () => {
	test("splits plain runs and links, in order", () => {
		expect(parseDescriptionLinks(text)).toEqual([
			{ text: "Born in the ", link: null },
			{ text: "Cretaceous", link: { kind: "period", id: 12 } },
			{ text: ", long after the ", link: null },
			{ text: "Big Bang", link: { kind: "event", id: 1 } },
			{ text: ".", link: null },
		])
	})

	test("leaves a text without links whole", () => {
		expect(parseDescriptionLinks("No link here.")).toEqual([
			{ text: "No link here.", link: null },
		])
	})

	test("keeps malformed markup as text", () => {
		for (const broken of ["[Cretaceous](era:12)", "[Cretaceous](period:x)"]) {
			expect(parseDescriptionLinks(broken)).toEqual([
				{ text: broken, link: null },
			])
		}
	})
})

describe("stripDescriptionLinks", () => {
	test("keeps the linked words, drops the markup", () => {
		expect(stripDescriptionLinks(text)).toBe(
			"Born in the Cretaceous, long after the Big Bang.",
		)
	})
})
