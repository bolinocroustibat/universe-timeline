<script lang="ts">
import { displaySettings } from "#lib/stores/displayStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * Shows or hides the geological periods band: one square button drawn like a half of
 * the day/night switch (ThemeToggle), an engraved ammonite. Shown, it is drawn in full
 * ink and underlined in the accent; hidden, it is faded until hovered.
 */

const label = { en: "Geological strata", fr: "Strates géologiques" }

/** Ammonite in a 24×24 box: an Archimedean spiral, ribs across its last whorl and a
 *  line closing the aperture */
const CENTRE = 12
const INNER_RADIUS = 1.1
const TURNS = 2.3
const SPAN = TURNS * 2 * Math.PI
/** Radius gained per radian, so the spiral ends 8.6 from the inner radius */
const GROWTH = 8.6 / SPAN
/** Gap between two whorls */
const WHORL_GAP = GROWTH * 2 * Math.PI

const radiusAt = (angle: number): number => INNER_RADIUS + GROWTH * angle
const point = (radius: number, angle: number): string =>
	`${(CENTRE + radius * Math.cos(angle)).toFixed(2)} ${(CENTRE + radius * Math.sin(angle)).toFixed(2)}`

function buildSpiral(): string {
	const points: string[] = []
	for (let angle = 0; angle <= SPAN; angle += 0.15) {
		points.push(point(radiusAt(angle), angle))
	}
	return `M${points.join("L")}`
}

/** Ribs over the last 1.15 turns, from the whorl inside to the outer one */
function buildRibs(): string {
	let path = ""
	for (let angle = SPAN - 2 * Math.PI * 1.15; angle < SPAN; angle += 0.42) {
		const outer = radiusAt(angle)
		path += `M${point(outer - WHORL_GAP, angle)}L${point(outer, angle)}`
	}
	return path
}

const SPIRAL = buildSpiral()
const RIBS = buildRibs()
const APERTURE = `M${point(radiusAt(SPAN) - WHORL_GAP, SPAN)}L${point(radiusAt(SPAN), SPAN)}`

function toggle(): void {
	$displaySettings.showGeologicalPeriods =
		!$displaySettings.showGeologicalPeriods
}
</script>

<button
	type="button"
	class={[
		"strata-toggle grid h-[26px] w-8 place-items-center border border-border cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent",
		{ "is-active": $displaySettings.showGeologicalPeriods },
	]}
	aria-pressed={$displaySettings.showGeologicalPeriods}
	aria-label={label[$currentLocale]}
	title={label[$currentLocale]}
	onclick={toggle}
>
	<svg class="h-[18px] w-[18px] overflow-visible" viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<path d={SPIRAL} stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"></path>
		<path d={RIBS} stroke="currentColor" stroke-width="0.9" stroke-linecap="round"></path>
		<path d={APERTURE} stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
	</svg>
</button>

<style>
	/* Same states as a half of the day/night switch (ThemeToggle.svelte) */
	.strata-toggle {
		color: var(--theme-muted);
		opacity: 0.55;
	}

	.strata-toggle:hover {
		color: var(--theme-foreground);
		opacity: 1;
	}

	.strata-toggle.is-active {
		color: var(--theme-foreground);
		opacity: 1;
		background: color-mix(in srgb, var(--theme-accent) 16%, transparent);
		box-shadow: inset 0 -2px 0 var(--theme-accent);
	}
</style>
