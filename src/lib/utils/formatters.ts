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
			after: " ap. J.-C.",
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

/**
 * Formats a year with abbreviated large numbers (million/billion)
 * @param year - The year to format (negative for BCE/BC)
 * @param locale - The locale to use for formatting (defaults to 'en')
 * @returns Formatted year string with appropriate abbreviation
 */
export function formatDate(
	year: number,
	locale: SupportedLocales = "en",
	withEra: boolean = true,
): string {
	const absYear = Math.abs(year)
	const localeStrings = TIME_LOCALES[locale]

	let baseString: string

	// Very round numbers should use higher-level units
	// Check if the year is exactly divisible by a higher unit
	if (absYear >= 1_000_000_000 && absYear % 1_000_000_000 === 0) {
		// Year is exactly divisible by 1 billion - use billion formatting
		const billions = absYear / 1_000_000_000
		const formatted = formatLargeNumber(billions, locale, {
			maximumFractionDigits: 0,
		})
		const form = billions === 1 ? "singular" : "plural"
		// Add "-" sign if not using era suffix (to indicate negative years)
		baseString = `${withEra ? "" : year < 0 ? "-" : ""}${formatted} ${localeStrings.numbers.billion[form]}`
	} else if (absYear >= 1_000_000 && absYear % 1_000_000 === 0) {
		// Year is exactly divisible by 1 million - use million formatting
		const millions = absYear / 1_000_000
		const formatted = formatLargeNumber(millions, locale, {
			maximumFractionDigits: 0,
		})
		const form = millions === 1 ? "singular" : "plural"
		// Add "-" sign if not using era suffix (to indicate negative years)
		baseString = `${withEra ? "" : year < 0 ? "-" : ""}${formatted} ${localeStrings.numbers.million[form]}`
	} else {
		// Default format for years
		// Add "-" sign if not using era suffix (to indicate negative years)
		baseString = formatYearNumber(withEra ? absYear : year, locale)
	}

	// Add era suffix if requested
	if (withEra) {
		const eraSuffix =
			year < 0 ? localeStrings.era.before : localeStrings.era.after
		return `${baseString}${eraSuffix}`
	}

	return baseString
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
 * Human-readable map scale for the timeline, e.g. "1 cm ≈ 150 millions d'années".
 * @param yearsPerPixel - Years represented by one CSS pixel
 * @param locale - Display locale
 * @returns The scale label, or an empty string when the scale is unknown
 */
export function formatTimelineScale(
	yearsPerPixel: number,
	locale: SupportedLocales = "en",
): string {
	const yearsPerCm = roundToSignificant(yearsPerPixel * CSS_PX_PER_CM, 2)
	if (yearsPerCm <= 0) return ""

	const units = SCALE_UNITS[locale]
	const [divisor, [singular, plural]] =
		yearsPerCm >= 1_000_000_000
			? [1_000_000_000, units.billion]
			: yearsPerCm >= 1_000_000
				? [1_000_000, units.million]
				: // Below a million, digits with the locale's grouping ("2 500 ans", "450,000 years")
					[1, units.year]

	const amount = yearsPerCm / divisor
	const formatted = formatLargeNumber(amount, locale, {
		maximumFractionDigits: 1,
	})
	// French uses the singular below 2 ("1,5 milliard"); English below or at 1
	const isPlural = locale === "fr" ? amount >= 2 : amount !== 1

	return `1 cm ≈ ${formatted} ${isPlural ? plural : singular}`
}

/** Reference year for "years ago" in geological ages (b2k, as for the Holocene's start). */
const GEOLOGICAL_PRESENT_YEAR = 2000

const AGE_WORDS: Record<
	SupportedLocales,
	{
		billion: string
		million: string
		/** Whole phrase around the bounds; `inUnit` is false when the last bound is in plain years */
		ago: (bounds: string, inUnit: boolean) => string
		today: string
	}
> = {
	en: {
		billion: "billion",
		million: "million",
		ago: (bounds) => `${bounds} years ago`,
		today: "today",
	},
	fr: {
		billion: "milliards",
		million: "millions",
		ago: (bounds, inUnit) => `il y a ${bounds} ${inUnit ? "d'années" : "ans"}`,
		today: "aujourd'hui",
	},
}

/**
 * Span of a geological period as an age, with each bound's margin: "443.8 ± 0.75 –
 * 419.6 million years ago", "il y a 2,58 millions – 11 700 ans". `start`/`end` are
 * calendar years and the uncertainties full widths, as in geologicalPeriods.jsonc; an
 * end at or after `presentYear` reads "today".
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
	const bound = (year: number, uncertainty: number) => {
		const ago = GEOLOGICAL_PRESENT_YEAR - year
		const [divisor, unit] =
			ago >= 1_000_000_000
				? [1_000_000_000, words.billion]
				: ago >= 1_000_000
					? [1_000_000, words.million]
					: [1, ""]
		const options = { maximumFractionDigits: divisor === 1 ? 0 : 2 }
		const value = formatLargeNumber(ago / divisor, locale, options)
		const margin =
			uncertainty > 0
				? ` ± ${formatLargeNumber(uncertainty / 2 / divisor, locale, options)}`
				: ""
		return { text: `${value}${margin}`, unit }
	}
	const withUnit = ({ text, unit }: { text: string; unit: string }): string =>
		unit ? `${text} ${unit}` : text

	const from = bound(start, startUncertainty)
	if (end >= presentYear) {
		return `${words.ago(withUnit(from), from.unit !== "")} – ${words.today}`
	}
	const to = bound(end, endUncertainty)
	const bounds =
		from.unit === to.unit
			? withUnit({ text: `${from.text} – ${to.text}`, unit: to.unit })
			: `${withUnit(from)} – ${withUnit(to)}`
	return words.ago(bounds, to.unit !== "")
}
