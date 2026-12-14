import type { SupportedLocales } from "#lib/types/index.js"
import {
	formatLargeNumber,
	pickSharedYearUnit,
	pickYearUnit,
	YEAR_UNIT_DIVISORS,
	type YearUnit,
	yearUnitWord,
} from "#lib/utils/yearFormat.js"

/**
 * The data's convention for ages before present: recent ages are counted from 2000 (b2k,
 * as for the Holocene's start, 11,700 b2k = year -9700), deep-time ages are written as
 * negative years (538.8 Ma = -538,800,000), the 2000 years between year 0 and the
 * present being far below their precision.
 */
const GEOLOGICAL_PRESENT_YEAR = 2000
const DEEP_TIME_AGE = 1_000_000

/** Age before present of a data year (see GEOLOGICAL_PRESENT_YEAR). */
export function geologicalAgeOf(year: number): number {
	return year <= -DEEP_TIME_AGE ? -year : GEOLOGICAL_PRESENT_YEAR - year
}

const AGE_WORDS: Record<
	SupportedLocales,
	{
		/** Whole phrase around the bounds; `inUnit` is false when the last bound is in plain years */
		ago: (bounds: string, inUnit: boolean) => string
		today: string
	}
> = {
	en: {
		ago: (bounds) => `${bounds} years ago`,
		today: "today",
	},
	fr: {
		ago: (bounds, inUnit) => `il y a ${bounds} ${inUnit ? "d'années" : "ans"}`,
		today: "aujourd'hui",
	},
}

/**
 * Span of a geological period as an age, with each bound's margin: "443.8 ± 0.75 –
 * 419.6 million years ago", "il y a 2,58 millions – 11 700 ans". `start`/`end` are
 * calendar years and the uncertainties full widths, as in geologicalPeriods.jsonc; an
 * end at or after `presentYear` reads "today". Both bounds share a unit when they can
 * (see pickSharedYearUnit).
 */
export function formatGeologicalPeriodSpan({
	start,
	startUncertainty,
	end,
	endUncertainty,
	presentYear,
	locale = "en",
}: {
	start: number
	startUncertainty: number
	end: number
	endUncertainty: number
	presentYear: number
	locale?: SupportedLocales
}): string {
	const words = AGE_WORDS[locale]
	const ageOf = geologicalAgeOf
	// Ages keep their published precision (251.902 million, 4.567 billion); margins keep
	// 2 significant digits, however small in the bound's unit (4.031 ± 0.003 billion)
	const bound = (age: number, uncertainty: number, unit: YearUnit): string => {
		const divisor = YEAR_UNIT_DIVISORS[unit]
		const value = formatLargeNumber(age / divisor, locale, {
			maximumFractionDigits: unit === "year" ? 0 : 3,
		})
		const margin =
			uncertainty > 0
				? ` ± ${formatLargeNumber(uncertainty / 2 / divisor, locale, {
						maximumSignificantDigits: 2,
					})}`
				: ""
		return `${value}${margin}`
	}
	const withWord = (text: string, unit: YearUnit, ages: number[]): string => {
		const word = yearUnitWord(
			unit,
			ages.map((age) => age / YEAR_UNIT_DIVISORS[unit]),
			locale,
		)
		return word ? `${text} ${word}` : text
	}

	const fromAge = ageOf(start)
	if (end >= presentYear) {
		const unit = pickYearUnit(fromAge)
		const from = withWord(bound(fromAge, startUncertainty, unit), unit, [
			fromAge,
		])
		return `${words.ago(from, unit !== "year")} – ${words.today}`
	}
	const toAge = ageOf(end)
	const sharedUnit = pickSharedYearUnit([fromAge, toAge])
	if (sharedUnit) {
		const bounds = `${bound(fromAge, startUncertainty, sharedUnit)} – ${bound(toAge, endUncertainty, sharedUnit)}`
		return words.ago(
			withWord(bounds, sharedUnit, [fromAge, toAge]),
			sharedUnit !== "year",
		)
	}
	const fromUnit = pickYearUnit(fromAge)
	const toUnit = pickYearUnit(toAge)
	const from = withWord(bound(fromAge, startUncertainty, fromUnit), fromUnit, [
		fromAge,
	])
	const to = withWord(bound(toAge, endUncertainty, toUnit), toUnit, [toAge])
	return words.ago(`${from} – ${to}`, toUnit !== "year")
}
