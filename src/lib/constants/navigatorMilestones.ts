import type { LocalizedText } from "#lib/types/index.js"
import { TIME_CONSTANTS } from "./timeline"

/** Engraved icons drawn by NavigatorMilestoneIcon.svelte. */
export type NavigatorMilestoneIcon =
	| "big-bang"
	| "milky-way"
	| "solar-system"
	| "life"
	| "oxygen"
	| "complex-cells"
	| "vertebrates"

export interface NavigatorMilestone {
	id: string
	year: number
	icon: NavigatorMilestoneIcon
	label: LocalizedText
	/**
	 * 1 is always shown; when two milestones would overlap on a narrow navigator, the one
	 * with the higher number gives way (see buildNavigatorMilestonePositions).
	 */
	priority: number
}

/**
 * Fixed visual anchors on the navigator track (years match events in events.jsonc). The
 * navigator is linear, so the whole Phanerozoic fits in its last few percent: the
 * present day is its right end rather than a "humans" milestone, which would overlap.
 */
export const NAVIGATOR_MILESTONES: readonly NavigatorMilestone[] = [
	{
		id: "big-bang",
		year: TIME_CONSTANTS.START_YEAR,
		icon: "big-bang",
		label: { en: "Big Bang", fr: "Big-bang" },
		priority: 1,
	},
	{
		id: "milky-way",
		year: -12_600_000_000,
		icon: "milky-way",
		label: { en: "Milky Way", fr: "Voie lactée" },
		priority: 2,
	},
	{
		id: "solar-system",
		year: -4_568_000_000,
		icon: "solar-system",
		label: { en: "Solar system", fr: "Système solaire" },
		priority: 1,
	},
	{
		id: "life",
		year: -3_800_000_000,
		icon: "life",
		label: { en: "Origin of life", fr: "Apparition de la vie" },
		priority: 2,
	},
	{
		id: "oxygen",
		year: -2_400_000_000,
		icon: "oxygen",
		label: { en: "Great Oxidation Event", fr: "Grande Oxydation" },
		priority: 3,
	},
	{
		id: "complex-cells",
		year: -1_700_000_000,
		icon: "complex-cells",
		label: {
			en: "Complex cells (eukaryotes)",
			fr: "Cellules complexes (eucaryotes)",
		},
		priority: 3,
	},
	{
		id: "vertebrates",
		year: -518_000_000,
		icon: "vertebrates",
		label: {
			en: "First vertebrates (fish)",
			fr: "Premiers vertébrés (poissons)",
		},
		priority: 2,
	},
] as const
