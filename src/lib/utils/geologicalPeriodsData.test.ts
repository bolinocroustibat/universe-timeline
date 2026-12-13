import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import type { GeologicalPeriodSource } from "#lib/utils/geologicalPeriodColors.js"
import { parseJsonc } from "#lib/utils/jsonc.js"

// Checks static/geologicalPeriods.jsonc as edited by hand: unique ids, existing parents,
// periods nested in their parent and contiguous with their siblings, consistent
// durations, non-negative uncertainties (a boundary's carried by the later period's
// start), bilingual texts and chart colours.
const periods = parseJsonc<GeologicalPeriodSource[]>(
	readFileSync(
		new URL("../../../static/geologicalPeriods.jsonc", import.meta.url),
		"utf8",
	),
)
const byId = new Map(periods.map((period) => [period.id, period]))

describe("static/geologicalPeriods.jsonc", () => {
	test("ids are unique", () => {
		expect(byId.size).toBe(periods.length)
	})

	test("siblings follow each other with no gap or overlap", () => {
		const siblings = new Map<number | null, GeologicalPeriodSource[]>()
		for (const period of periods) {
			const group = siblings.get(period.parentPeriodId) ?? []
			group.push(period)
			siblings.set(period.parentPeriodId, group)
		}
		for (const group of siblings.values()) {
			const sorted = [...group].sort((a, b) => a.start - b.start)
			for (let i = 1; i < sorted.length; i++) {
				expect(`${sorted[i]?.name.en} starts at ${sorted[i]?.start}`).toBe(
					`${sorted[i]?.name.en} starts at ${sorted[i - 1]?.end}`,
				)
			}
		}
	})

	for (const period of periods) {
		const label = `${period.name.en} (${period.id})`

		test(`${label} has a valid span and uncertainties`, () => {
			expect(period.end).toBeGreaterThan(period.start)
			expect(period.duration).toBe(period.end - period.start)
			expect(period.startUncertainty).toBeGreaterThanOrEqual(0)
			expect(period.endUncertainty).toBe(0)
		})

		test(`${label} sits inside its parent`, () => {
			if (period.parentPeriodId === null) return
			const parent = byId.get(period.parentPeriodId)
			expect(parent).toBeDefined()
			if (!parent) return
			expect(period.start).toBeGreaterThanOrEqual(parent.start)
			expect(period.end).toBeLessThanOrEqual(parent.end)
		})

		test(`${label} has texts in both locales and a chart colour`, () => {
			for (const text of [period.name, period.description]) {
				expect(text.en.trim()).not.toBe("")
				expect(text.fr.trim()).not.toBe("")
			}
			expect(period.color ?? "").toMatch(/^#[0-9A-Fa-f]{6}$/)
		})

		test(`${label} has well-formed sources, if any`, () => {
			if (period.sources === undefined) return
			expect(period.sources.length).toBeGreaterThan(0)
			for (const source of period.sources) {
				expect(Object.keys(source).sort()).toEqual(["label", "url"])
				expect(source.label.trim()).not.toBe("")
				expect(new URL(source.url).protocol).toBe("https:")
			}
		})
	}
})
