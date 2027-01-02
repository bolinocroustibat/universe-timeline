import { describe, expect, test } from "bun:test"
import { SITE_DESCRIPTION, SITE_TITLE } from "#lib/constants/site.js"
import type { PointEvent } from "#lib/types/index.js"
import {
	getLinkPreview,
	getPageTitle,
	LINK_PREVIEW_DESCRIPTION_MAX,
	truncateText,
} from "#lib/utils/linkPreview.js"

const origin = "https://example.org"

const bigBang: PointEvent = {
	id: 1,
	importance: 1,
	date: -13_787_000_000,
	dateUncertainty: 0,
	ageUncertainty: 40_000_000,
	name: { en: "Big Bang", fr: "Big-bang" },
	description: { en: "The universe begins.", fr: "L'univers commence." },
}
const galaxies: PointEvent = {
	...bigBang,
	id: 77,
	name: { en: "First galaxies", fr: "Premières galaxies" },
	image: {
		file: "hubble-ultra-deep-field.webp",
		width: 600,
		height: 548,
		alt: { en: "Distant galaxies", fr: "Des galaxies lointaines" },
		author: "NASA",
		licence: "public domain",
		url: "https://commons.wikimedia.org/",
	},
}
const silurian = {
	id: 33,
	name: { en: "Silurian", fr: "Silurien" },
	start: -443_800_000,
	startUncertainty: 1_500_000,
	end: -419_200_000,
	endUncertainty: 3_200_000,
	description: {
		en: "Life colonizes the land.",
		fr: "La vie gagne les terres.",
	},
}
const data = { events: [bigBang, galaxies], periods: [silurian] }
const none = { eventId: null, periodId: null }

describe("getLinkPreview", () => {
	test("shows the linked event and its date, in the page's language", () => {
		expect(getLinkPreview({ ...none, eventId: 1 }, data, "fr", origin)).toEqual(
			{
				title: "Big-bang",
				description:
					"13,787 milliards av. J.-C. ± 20 millions — L'univers commence.",
				image: null,
				search: "?event=1",
			},
		)
	})

	test("gives the event's image an absolute URL", () => {
		expect(
			getLinkPreview({ ...none, eventId: 77 }, data, "en", origin).image,
		).toEqual({
			url: "https://example.org/images/events/hubble-ultra-deep-field.webp",
			width: 600,
			height: 548,
			alt: "Distant galaxies",
		})
	})

	test("shows the linked geological period and its span", () => {
		const preview = getLinkPreview(
			{ ...none, periodId: 33 },
			data,
			"en",
			origin,
		)
		expect(preview.title).toBe("Silurian")
		expect(preview.description).toBe(
			"443.8 ± 0.75 – 419.2 ± 1.6 million years ago — Life colonizes the land.",
		)
		expect(preview.search).toBe("?period=33")
	})

	test("falls back on the site's preview without a card, or for an unknown id", () => {
		const site = {
			title: SITE_TITLE.en,
			description: SITE_DESCRIPTION.en,
			image: null,
			search: "",
		}
		expect(getLinkPreview(none, data, "en", origin)).toEqual(site)
		expect(
			getLinkPreview({ ...none, eventId: 999 }, data, "en", origin),
		).toEqual(site)
	})

	test("quotes the description without its links' markup", () => {
		const linked = {
			...bigBang,
			description: { en: "After the [Cretaceous](period:33).", fr: "" },
		}
		const preview = getLinkPreview(
			{ ...none, eventId: 1 },
			{ events: [linked], periods: [] },
			"en",
			origin,
		)
		expect(preview.description.endsWith("— After the Cretaceous.")).toBe(true)
	})

	test("cuts a long description", () => {
		const long = {
			...bigBang,
			description: { en: "word ".repeat(100), fr: "" },
		}
		const preview = getLinkPreview(
			{ ...none, eventId: 1 },
			{ events: [long], periods: [] },
			"en",
			origin,
		)
		expect(preview.description.length).toBeLessThanOrEqual(
			LINK_PREVIEW_DESCRIPTION_MAX,
		)
	})
})

describe("getPageTitle", () => {
	test("puts the open card's name before the site's title", () => {
		expect(getPageTitle("Silurien", "fr")).toBe(`Silurien — ${SITE_TITLE.fr}`)
	})

	test("is the site's title without a card", () => {
		expect(getPageTitle(null, "en")).toBe(SITE_TITLE.en)
	})
})

describe("truncateText", () => {
	test("keeps a text that fits", () => {
		expect(truncateText("Short text.", 20)).toBe("Short text.")
	})

	test("cuts at the last whole word, without trailing punctuation", () => {
		expect(truncateText("The first stars, massive and short-lived", 22)).toBe(
			"The first stars…",
		)
		expect(truncateText("Unbreakableword", 8)).toBe("Unbreak…")
	})
})
