import { describe, expect, test } from "bun:test"
import { formatGeologicalPeriodSpan } from "#lib/utils/geologicalAgeFormat.js"

describe("formatGeologicalPeriodSpan", () => {
	test("gives both bounds in one unit, with their margins", () => {
		const span = {
			start: -443_800_000,
			startUncertainty: 1_500_000,
			end: -419_620_000,
			endUncertainty: 0,
			presentYear: 2026,
		}
		expect(formatGeologicalPeriodSpan(span)).toBe(
			"443.8 ± 0.75 – 419.62 million years ago",
		)
		expect(formatGeologicalPeriodSpan({ ...span, locale: "fr" })).toBe(
			"il y a 443,8 ± 0,75 – 419,62 millions d'années",
		)
	})

	test("gives each bound its unit when they differ, and today for the present", () => {
		expect(
			formatGeologicalPeriodSpan({
				start: -2_580_000,
				startUncertainty: 0,
				end: -9_700,
				endUncertainty: 0,
				presentYear: 2026,
			}),
		).toBe("2.58 million – 11,700 years ago")
		expect(
			formatGeologicalPeriodSpan({
				start: -9_700,
				startUncertainty: 0,
				end: 2026,
				endUncertainty: 0,
				presentYear: 2026,
				locale: "fr",
			}),
		).toBe("il y a 11\u202f700 ans – aujourd'hui")
	})
})

describe("formatGeologicalPeriodSpan precision", () => {
	test("keeps published ages and small margins", () => {
		// Pliocene: 5.333 Ma, not 5.335 (deep time is not counted from 2000)
		expect(
			formatGeologicalPeriodSpan({
				start: -5_333_000,
				startUncertainty: 0,
				end: -2_580_000,
				endUncertainty: 0,
				presentYear: 2026,
			}),
		).toBe("5.333 – 2.58 million years ago")
		// Archean: ± 3 million years in billions, not ± 0
		expect(
			formatGeologicalPeriodSpan({
				start: -4_031_000_000,
				startUncertainty: 6_000_000,
				end: -2_500_000_000,
				endUncertainty: 0,
				presentYear: 2026,
				locale: "fr",
			}),
		).toBe("il y a 4,031 ± 0,003 – 2,5 milliards d'années")
		// Triassic: 251.902 ± 0.024
		expect(
			formatGeologicalPeriodSpan({
				start: -251_902_000,
				startUncertainty: 48_000,
				end: -201_400_000,
				endUncertainty: 400_000,
				presentYear: 2026,
			}),
		).toBe("251.902 ± 0.024 – 201.4 ± 0.2 million years ago")
	})
})

describe("formatGeologicalPeriodSpan shared units", () => {
	test("a span from billions to millions reads in millions", () => {
		expect(
			formatGeologicalPeriodSpan({
				start: -2_500_000_000,
				startUncertainty: 0,
				end: -538_800_000,
				endUncertainty: 0,
				presentYear: 2026,
				locale: "fr",
			}),
		).toBe("il y a 2\u202f500 – 538,8 millions d'années")
	})
})
