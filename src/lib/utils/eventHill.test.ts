import { describe, expect, test } from "bun:test"
import { buildEventHillPath } from "#lib/utils/eventHill.js"

describe("buildEventHillPath", () => {
	test("uncertain bounds without a core make a bell: two curves meeting at the top", () => {
		const d = buildEventHillPath({
			width: 200,
			height: 36,
			coreLeft: 100,
			coreRight: 100,
			startFixed: false,
			endFixed: false,
		})
		expect(d.startsWith("M0 36 C")).toBe(true)
		expect(d.match(/C/g)?.length).toBe(2)
		expect(d).toContain(" 100 0 L100 0 C")
		expect(d.endsWith("200 36 Z")).toBe(true)
	})

	test("fixed bounds are vertical walls around a flat top", () => {
		expect(
			buildEventHillPath({
				width: 200,
				height: 36,
				coreLeft: 0,
				coreRight: 200,
				startFixed: true,
				endFixed: true,
			}),
		).toBe("M0 36 L0 0 L200 0 L200 36 Z")
	})

	test("fixed start, uncertain end: a wall, a plateau, then a slope", () => {
		const d = buildEventHillPath({
			width: 300,
			height: 36,
			coreLeft: 0,
			coreRight: 180,
			startFixed: true,
			endFixed: false,
		})
		expect(d.startsWith("M0 36 L0 0 L180 0 C")).toBe(true)
		expect(d.endsWith("300 36 Z")).toBe(true)
	})

	test("keeps the core inside the hill", () => {
		const d = buildEventHillPath({
			width: 100,
			height: 20,
			coreLeft: -50,
			coreRight: 400,
			startFixed: true,
			endFixed: true,
		})
		expect(d).toBe("M0 20 L0 0 L100 0 L100 20 Z")
	})
})
