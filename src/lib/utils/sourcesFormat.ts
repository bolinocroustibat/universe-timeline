import type { SupportedLocales } from "#lib/types/index.js"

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
