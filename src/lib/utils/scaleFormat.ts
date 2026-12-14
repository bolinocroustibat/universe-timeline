import type { SupportedLocales } from "#lib/types/index.js"
import {
	formatLargeNumber,
	pickYearUnit,
	YEAR_UNIT_DIVISORS,
} from "#lib/utils/yearFormat.js"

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
