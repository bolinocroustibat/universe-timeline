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

const YEAR_UNIT_DIVISORS: Record<YearUnit, number> = {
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
function yearUnitWord(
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

// Name of each zoom tier as a duration (the spacing of the timeline's major ticks),
// so it holds wherever the view is on the timeline
const ZOOM_TIER_LABELS: Record<string, Record<SupportedLocales, string>> = {
	universe: { en: "Billions of years", fr: "Milliards d'années" },
	"hundred-million": {
		en: "Hundreds of millions",
		fr: "Centaines de millions",
	},
	"ten-million": { en: "Tens of millions", fr: "Dizaines de millions" },
	million: { en: "Millions of years", fr: "Millions d'années" },
	"hundred-thousand": {
		en: "Hundreds of thousands",
		fr: "Centaines de milliers",
	},
	"ten-thousand": { en: "Tens of thousands", fr: "Dizaines de milliers" },
	thousand: { en: "Millennia", fr: "Millénaires" },
	century: { en: "Centuries", fr: "Siècles" },
}

/**
 * Returns the localized name of a zoom tier, as a duration (Billions of years, Millennia…).
 */
export function formatZoomTierLabel(
	tierId: string,
	locale: SupportedLocales = "en",
): string {
	return ZOOM_TIER_LABELS[tierId]?.[locale] ?? tierId
}

/** CSS pixels per centimetre (CSS defines 1in = 96px = 2.54cm). */
export const CSS_PX_PER_CM = 96 / 2.54

const SCALE_UNITS: Record<
	SupportedLocales,
	{
		billion: [string, string]
		million: [string, string]
		year: [string, string]
	}
> = {
	en: {
		billion: ["billion years", "billion years"],
		million: ["million years", "million years"],
		year: ["year", "years"],
	},
	fr: {
		billion: ["milliard d'années", "milliards d'années"],
		million: ["million d'années", "millions d'années"],
		year: ["an", "ans"],
	},
}

function roundToSignificant(value: number, digits: number): number {
	if (value <= 0 || !Number.isFinite(value)) return 0
	const magnitude = 10 ** (Math.floor(Math.log10(value)) - digits + 1)
	return Math.round(value / magnitude) * magnitude
}

/**
 * A duration in years in the largest fitting unit: "150 million years", "1,5 milliard
 * d'années", "2 500 ans" (below a million, digits with the locale's grouping).
 */
export function formatYearsAmount(
	years: number,
	locale: SupportedLocales = "en",
): string {
	const unit = pickYearUnit(years)
	const [singular, plural] = SCALE_UNITS[locale][unit]
	const amount = years / YEAR_UNIT_DIVISORS[unit]
	const formatted = formatLargeNumber(amount, locale, {
		maximumFractionDigits: 1,
	})
	// French uses the singular below 2 ("1,5 milliard"); English below or at 1
	const isPlural = locale === "fr" ? amount >= 2 : amount !== 1
	return `${formatted} ${isPlural ? plural : singular}`
}

/**
 * Timeline scale as "1 cm ≈ 150 million years", rounded to 2 significant digits (used
 * as the scale bar's accessible label).
 *
 * @returns The scale label, or an empty string when the scale is unknown
 */
export function formatTimelineScale(
	yearsPerPixel: number,
	locale: SupportedLocales = "en",
): string {
	const yearsPerCm = roundToSignificant(yearsPerPixel * CSS_PX_PER_CM, 2)
	if (!(yearsPerCm > 0)) return ""
	return `1 cm ≈ ${formatYearsAmount(yearsPerCm, locale)}`
}

/** Longest scale bar drawn in the footer (px). */
export const SCALE_BAR_MAX_WIDTH_PX = 120

/**
 * A cartographer's scale bar for the timeline: the roundest duration (1, 2 or 5 × 10ⁿ
 * years) whose length fits in `maxWidthPx`, with its label. Its width follows the zoom.
 *
 * @returns null when the scale is unknown
 */
export function getTimelineScaleBar(
	yearsPerPixel: number,
	locale: SupportedLocales = "en",
	maxWidthPx: number = SCALE_BAR_MAX_WIDTH_PX,
): { years: number; widthPx: number; label: string } | null {
	if (!(yearsPerPixel > 0)) return null
	const maxYears = yearsPerPixel * maxWidthPx
	const power = 10 ** Math.floor(Math.log10(maxYears))
	const years =
		[5, 2, 1].map((step) => step * power).find((value) => value <= maxYears) ??
		power
	return {
		years,
		widthPx: years / yearsPerPixel,
		label: formatYearsAmount(years, locale),
	}
}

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

const WIKIPEDIA_LABEL_PREFIX = "Wikipedia: "
const WIKIPEDIA_NAME: Record<SupportedLocales, string> = {
	en: "Wikipedia",
	fr: "Wikipédia",
}

/**
 * A source's label as a card's footnote shows it: "Wikipedia: Local Bubble" becomes
 * "Wikipédia (Local Bubble)" in French, a paper ("Wallner et al. 2016, Nature") is
 * left as it is.
 */
export function formatEventSourceLabel(
	label: string,
	locale: SupportedLocales = "en",
): string {
	if (!label.startsWith(WIKIPEDIA_LABEL_PREFIX)) return label
	const article = label.slice(WIKIPEDIA_LABEL_PREFIX.length)
	return `${WIKIPEDIA_NAME[locale]} (${article})`
}

/** A footnote of sources as a card or period shows it, to measure it: "Sources : …" */
export function formatSourcesLine(
	sources: { label: string }[],
	locale: SupportedLocales = "en",
): string {
	if (sources.length === 0) return ""
	const labels = sources.map((source) =>
		formatEventSourceLabel(source.label, locale),
	)
	return `Sources${locale === "fr" ? " :" : ":"} ${labels.join(" · ")}`
}
