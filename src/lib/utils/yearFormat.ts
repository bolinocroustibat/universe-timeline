import type { SupportedLocales } from "#lib/types/index.js"

type TimeLocale = {
	numbers: {
		billion: { singular: string; plural: string }
		million: { singular: string; plural: string }
	}
	era: {
		before: string
		after: string
	}
}

// Locale-specific time-related strings
const TIME_LOCALES: Record<SupportedLocales, TimeLocale> = {
	en: {
		numbers: {
			billion: {
				singular: "billion",
				plural: "billion",
			},
			million: {
				singular: "million",
				plural: "million",
			},
		},
		era: {
			before: " BCE",
			after: " CE",
		},
	},
	fr: {
		numbers: {
			billion: {
				singular: "milliard",
				plural: "milliards",
			},
			million: {
				singular: "million",
				plural: "millions",
			},
		},
		era: {
			before: " av. J.-C.",
			after: " apr. J.-C.",
		},
	},
}

// Common formatting options
const DEFAULT_NUMBER_FORMAT_OPTIONS: Intl.NumberFormatOptions = {
	maximumFractionDigits: 0,
	useGrouping: true,
}

/**
 * Formats a large number with thousand separators according to locale
 * @param number - The number to format
 * @param locale - The locale to use for formatting (defaults to 'en')
 * @param options - Additional Intl.NumberFormat options
 * @returns Formatted number string (e.g., "1,000,000" for en, "1 000 000" for fr)
 */
export function formatLargeNumber(
	number: number,
	locale: SupportedLocales = "en",
	options: Intl.NumberFormatOptions = DEFAULT_NUMBER_FORMAT_OPTIONS,
): string {
	return new Intl.NumberFormat(locale, options).format(number)
}

/**
 * A year as a number: like other numbers, except that years under 10,000 take no
 * thousands separator, in English as in French ("1929", "3300 BCE", but "10,000 BCE").
 */
function formatYearNumber(year: number, locale: SupportedLocales): string {
	return Math.abs(year) < 10_000
		? formatLargeNumber(year, locale, {
				...DEFAULT_NUMBER_FORMAT_OPTIONS,
				useGrouping: false,
			})
		: formatLargeNumber(year, locale)
}

/**
 * Formats the half-width of a date's uncertainty, shown as "± …" on event cards.
 * It is a duration, not a year: it keeps its thousands separator ("± 1,500").
 * Keeps one decimal for small odd margins (an uncertainty of 5 years is ± 2.5, not ± 3).
 */
export function formatUncertaintyMargin(
	halfUncertainty: number,
	locale: SupportedLocales = "en",
): string {
	if (Number.isInteger(halfUncertainty) && halfUncertainty >= 10_000) {
		return formatDate(halfUncertainty, locale, false)
	}
	if (Number.isInteger(halfUncertainty)) {
		return formatLargeNumber(halfUncertainty, locale)
	}
	return formatLargeNumber(halfUncertainty, locale, {
		maximumFractionDigits: 1,
	})
}

/** The units years are read in; "year" means plain digits. */
export type YearUnit = "billion" | "million" | "year"

export const YEAR_UNIT_DIVISORS: Record<YearUnit, number> = {
	billion: 1_000_000_000,
	million: 1_000_000,
	year: 1,
}

/**
 * The unit an amount of years reads in: the largest one it reaches. With `exact`, the
 * amount must also be a whole number of thousandths of that unit, so that 3 decimals
 * lose nothing: 13,786,620,000 reads 13,786.62 million, not 13.787 billion, which would
 * merge it with the Big Bang.
 */
export function pickYearUnit(years: number, exact: boolean = false): YearUnit {
	const absYears = Math.abs(years)
	const fits = (unit: YearUnit): boolean => {
		const divisor = YEAR_UNIT_DIVISORS[unit]
		return absYears >= divisor && (!exact || absYears % (divisor / 1000) === 0)
	}
	if (fits("billion")) return "billion"
	if (fits("million")) return "million"
	return "year"
}

/**
 * One unit for the bounds of a span, so they read side by side ("13,787 – 13,786.63
 * million"): the smallest of their own units when they all read in millions or
 * billions, plain years when they all do, and null when only some do ("2.58 million –
 * 11,700 years": 2,580,000 in digits would be harder to read).
 */
export function pickSharedYearUnit(
	values: number[],
	exact: boolean = false,
): YearUnit | null {
	const units = values.map((value) => pickYearUnit(value, exact))
	if (units.includes("year")) {
		return units.every((unit) => unit === "year") ? "year" : null
	}
	return units.includes("million") ? "million" : "billion"
}

/**
 * The word for a unit after `amounts` (in that unit): French takes the singular below
 * 2 ("1,5 milliard"), and so does a span only when all its amounts are below 2.
 */
export function yearUnitWord(
	unit: YearUnit,
	amounts: number[],
	locale: SupportedLocales,
): string {
	if (unit === "year") return ""
	const words = TIME_LOCALES[locale].numbers[unit]
	return amounts.every((amount) => Math.abs(amount) < 2)
		? words.singular
		: words.plural
}

/** A year's digits in a unit, without sign or word (up to 3 decimals in a unit). */
function formatYearDigits(
	year: number,
	unit: YearUnit,
	locale: SupportedLocales,
): string {
	const absYear = Math.abs(year)
	if (unit === "year") return formatYearNumber(absYear, locale)
	return formatLargeNumber(absYear / YEAR_UNIT_DIVISORS[unit], locale, {
		maximumFractionDigits: 3,
	})
}

function eraSuffix(year: number, locale: SupportedLocales): string {
	const { era } = TIME_LOCALES[locale]
	return year < 0 ? era.before : era.after
}

/**
 * Formats a year, large ones in billions or millions with up to 3 decimals (13.787
 * billion, 538.8 million) as long as that loses nothing (see pickYearUnit).
 * @param year - The year to format (negative for BCE/BC)
 * @param withEra - Era suffix ("BCE"); without it, a negative year takes a "-" sign
 */
export function formatDate(
	year: number,
	locale: SupportedLocales = "en",
	withEra: boolean = true,
): string {
	const unit = pickYearUnit(year, true)
	const digits = formatYearDigits(year, unit, locale)
	const word = yearUnitWord(unit, [year / YEAR_UNIT_DIVISORS[unit]], locale)
	const amount = word ? `${digits} ${word}` : digits
	if (withEra) return `${amount}${eraSuffix(year, locale)}`
	return year < 0 ? `-${amount}` : amount
}

/**
 * Formats a span of years, the unit and era written once when the bounds share them
 * ("13,787 – ≈ 13,786.63 million BCE", "1939 – 1945 CE"), each bound with its own
 * otherwise ("500 BCE – 500 CE"). "≈" marks an uncertain bound.
 */
export function formatDateRange({
	start,
	end,
	startApprox = false,
	endApprox = false,
	locale = "en",
}: {
	start: number
	end: number
	startApprox?: boolean
	endApprox?: boolean
	locale?: SupportedLocales
}): string {
	const sharedUnit = pickSharedYearUnit([start, end], true)
	const sharedEra = start < 0 === end < 0
	const bound = (
		year: number,
		approx: boolean,
		withUnitAndEra: { unit: boolean; era: boolean },
	): string => {
		const unit = sharedUnit ?? pickYearUnit(year, true)
		const amounts =
			sharedUnit && sharedUnit !== "year"
				? [start, end].map((value) => value / YEAR_UNIT_DIVISORS[sharedUnit])
				: [year / YEAR_UNIT_DIVISORS[unit]]
		const word = withUnitAndEra.unit ? yearUnitWord(unit, amounts, locale) : ""
		const era = withUnitAndEra.era ? eraSuffix(year, locale) : ""
		const digits = formatYearDigits(year, unit, locale)
		return `${approx ? "≈ " : ""}${word ? `${digits} ${word}` : digits}${era}`
	}
	const from = bound(start, startApprox, {
		unit: sharedUnit === null,
		era: !sharedEra,
	})
	const to = bound(end, endApprox, { unit: true, era: true })
	return `${from} – ${to}`
}
