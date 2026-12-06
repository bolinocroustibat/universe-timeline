import { describe, expect, test } from "bun:test"
import { detailTitleFitsInContainer } from "#lib/utils/detailContentFit.js"

describe("detailTitleFitsInContainer", () => {
	test("rejects empty-sized containers", () => {
		expect(detailTitleFitsInContainer("Title", 100, 0)).toBe(false)
	})
})
