import { describe, expect, test } from "bun:test"
import {
	EVENT_CARD_IMAGE_BAND_PX,
	EVENT_CARD_IMAGE_GAP_PX,
	EVENT_CARD_IMAGE_INSET_X_PX,
} from "#lib/constants/index.js"
import type { CardImage } from "#lib/types/index.js"
import {
	formatImageCreditLine,
	formatImageLicence,
	getCardImageBox,
	getCardImageUrls,
	getDuotoneTables,
	getImageLicenceUrl,
	parseHexColor,
} from "#lib/utils/cardImage.js"

const image = (over: Partial<CardImage> = {}): CardImage => ({
	file: "crab-nebula.webp",
	width: 600,
	height: 400,
	alt: { en: "The Crab Nebula", fr: "La nébuleuse du Crabe" },
	author: "NASA, ESA",
	licence: "public domain",
	url: "https://commons.wikimedia.org/wiki/File:Crab_Nebula.jpg",
	...over,
})

describe("getCardImageUrls", () => {
	test("the card's file and its large version", () => {
		expect(getCardImageUrls(image())).toEqual({
			src: "/images/events/crab-nebula.webp",
			large: "/images/events/crab-nebula-large.webp",
		})
	})
})

describe("getCardImageBox", () => {
	test("a cropped image spans the card in a band", () => {
		const box = getCardImageBox(image(), 296)
		expect(box).toEqual({
			width: 296,
			height: EVENT_CARD_IMAGE_BAND_PX,
			inset: false,
			blockHeight: EVENT_CARD_IMAGE_BAND_PX + EVENT_CARD_IMAGE_GAP_PX,
		})
	})

	test("an image wider than the band is not cropped to it", () => {
		const box = getCardImageBox(image({ width: 600, height: 150 }), 296)
		expect(box.height).toBe(74)
	})

	test("a whole image keeps its shape, at most the band's height", () => {
		const box = getCardImageBox(
			image({ width: 400, height: 600, fit: "contain" }),
			296,
		)
		expect(box.inset).toBe(true)
		expect(box.height).toBe(EVENT_CARD_IMAGE_BAND_PX)
		expect(box.width).toBe(80)
	})

	test("a wide whole image stays inside the side margins", () => {
		const box = getCardImageBox(
			image({ width: 800, height: 200, fit: "contain" }),
			296,
		)
		expect(box.width).toBe(296 - 2 * EVENT_CARD_IMAGE_INSET_X_PX)
		expect(box.height).toBe(68)
	})
})

describe("image licences", () => {
	test("public domain is written in the card's language", () => {
		expect(formatImageLicence("public domain", "fr")).toBe("domaine public")
		expect(formatImageLicence("public domain", "en")).toBe("public domain")
		expect(formatImageLicence("CC BY 4.0", "fr")).toBe("CC BY 4.0")
	})

	test("Creative Commons licences link to their deed", () => {
		expect(getImageLicenceUrl("CC BY 2.0")).toBe(
			"https://creativecommons.org/licenses/by/2.0/",
		)
		expect(getImageLicenceUrl("CC BY-SA 3.0 IGO")).toBe(
			"https://creativecommons.org/licenses/by-sa/3.0/igo/",
		)
		expect(getImageLicenceUrl("CC BY-SA 2.0 UK")).toBe(
			"https://creativecommons.org/licenses/by-sa/2.0/uk/",
		)
		expect(getImageLicenceUrl("CC0")).toBe(
			"https://creativecommons.org/publicdomain/zero/1.0/",
		)
		expect(getImageLicenceUrl("public domain")).toBeNull()
	})

	test("the credit line, as the sources note shows it", () => {
		expect(formatImageCreditLine(image(), "fr")).toBe(
			"Image : NASA, ESA · domaine public · modifiée",
		)
		expect(
			formatImageCreditLine(image({ licence: "CC BY-SA 4.0" }), "en"),
		).toBe("Image: NASA, ESA · CC BY-SA 4.0 · modified")
	})
})

describe("two-tone images", () => {
	test("a hex color as channels from 0 to 1", () => {
		expect(parseHexColor(" #ff0080")).toEqual([1, 0, 128 / 255])
		expect(() => parseHexColor("red")).toThrow()
	})

	test("each channel runs from the dark color to the bright one", () => {
		expect(getDuotoneTables("#000000", "#ff8000")).toEqual([
			"0.000 1.000",
			"0.000 0.502",
			"0.000 0.000",
		])
	})
})
