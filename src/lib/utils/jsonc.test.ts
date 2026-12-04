import { describe, expect, test } from "bun:test"
import { parseJsonc } from "#lib/utils/jsonc.js"

describe("parseJsonc", () => {
	test("parses plain JSON", () => {
		expect(parseJsonc('[{"id": 1, "name": "Big Bang"}]')).toEqual([
			{ id: 1, name: "Big Bang" },
		])
	})

	test("ignores line and block comments", () => {
		const text = `[
			// The first event
			{ "id": 1, /* inline */ "date": -13787000000 }
			/* multi
			   line */
		]`
		expect(parseJsonc(text)).toEqual([{ id: 1, date: -13787000000 }])
	})

	test("keeps comment-like text inside strings", () => {
		const text =
			'{ "url": "https://example.org/a", "note": "a /* b */ c", "q": "say \\"//\\"" }'
		expect(parseJsonc(text)).toEqual({
			url: "https://example.org/a",
			note: "a /* b */ c",
			q: 'say "//"',
		})
	})

	test("allows trailing commas", () => {
		expect(parseJsonc('{ "a": [1, 2,], "b": "x,}", }')).toEqual({
			a: [1, 2],
			b: "x,}",
		})
	})

	test("still rejects invalid JSON", () => {
		expect(() => parseJsonc("{ id: 1 }")).toThrow()
	})
})
