<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import { formatDate, formatUncertaintyMargin } from "#lib/utils/formatters.js"

/**
 * A period boundary magnified: the Cambrian–Ordovician, 486.85 Ma ± 1.5 Ma, drawn from
 * 492 to 482 Ma (36 px per million years). The fade spans its uncertainty, as in
 * GeologicalPeriodCard; the era and eon go on across it.
 */

const PX_PER_MA = 36
const x = (ma: number): number => (492 - ma) * PX_PER_MA
const BOUNDARY_MA = 486.85
const HALF_UNCERTAINTY_MA = 1.5
const fade = {
	x0: x(BOUNDARY_MA + HALF_UNCERTAINTY_MA),
	x1: x(BOUNDARY_MA - HALF_UNCERTAINTY_MA),
}
const boundaryX = x(BOUNDARY_MA)
const AXIS = 134
const TICKS = [491, 489, 487, 485, 483]

const id = $props.id()
const tint = (color: string): string =>
	`color-mix(in srgb, ${color} var(--theme-period-tint), var(--theme-background))`
const COLORS = {
	cambrian: "#7FA056",
	ordovician: "#009270",
	paleozoic: "#99C08D",
	phanerozoic: "#9AD9DD",
}
const names = {
	cambrian: { en: "Cambrian", fr: "Cambrien" },
	ordovician: { en: "Ordovician", fr: "Ordovicien" },
	paleozoic: { en: "Paleozoic", fr: "Paléozoïque" },
	phanerozoic: { en: "Phanerozoic", fr: "Phanérozoïque" },
}

const boundaryLabel = $derived(
	`${formatDate(-BOUNDARY_MA * 1_000_000, $currentLocale, false).replace("-", "")} ± ${formatUncertaintyMargin(HALF_UNCERTAINTY_MA * 1_000_000, $currentLocale)}`,
)
</script>

<svg class="block h-auto w-full" viewBox="-6 0 384 152" aria-hidden="true">
	<defs>
		<linearGradient id="help-boundary-{id}" x1={fade.x0} x2={fade.x1} gradientUnits="userSpaceOnUse">
			<stop offset="0" stop-color={tint(COLORS.cambrian)}></stop>
			<stop offset="1" stop-color={tint(COLORS.ordovician)}></stop>
		</linearGradient>
	</defs>
	<rect x="0" y="6" width={fade.x0} height="34" style="fill: {tint(COLORS.cambrian)}"></rect>
	<rect x={fade.x0} y="6" width={fade.x1 - fade.x0} height="34" fill="url(#help-boundary-{id})"></rect>
	<rect x={fade.x1} y="6" width={360 - fade.x1} height="34" style="fill: {tint(COLORS.ordovician)}"></rect>
	<rect x="0" y="6" width="360" height="34" style="fill: none; stroke: var(--theme-foreground)"></rect>
	<text x={fade.x0 / 2} y="28" text-anchor="middle" style="fill: var(--theme-foreground); font: italic 13px var(--font-serif)">{names.cambrian[$currentLocale]}</text>
	<text x={(fade.x1 + 360) / 2} y="28" text-anchor="middle" style="fill: var(--theme-foreground); font: italic 13px var(--font-serif)">{names.ordovician[$currentLocale]}</text>
	<rect x="0" y="40" width="360" height="26" style="fill: {tint(COLORS.paleozoic)}; stroke: var(--theme-foreground)"></rect>
	<text x="180" y="57" text-anchor="middle" style="fill: var(--theme-foreground); font: italic 12px var(--font-serif)">{names.paleozoic[$currentLocale]}</text>
	<rect x="0" y="66" width="360" height="26" style="fill: {tint(COLORS.phanerozoic)}; stroke: var(--theme-foreground)"></rect>
	<text x="180" y="83" text-anchor="middle" style="fill: var(--theme-foreground); font: 600 12px var(--font-serif)">{names.phanerozoic[$currentLocale]}</text>
	<line x1={boundaryX} y1="6" x2={boundaryX} y2="40" style="stroke: var(--theme-foreground); stroke-width: 0.8px; stroke-dasharray: 2 3"></line>
	<path d="M{fade.x0} 100 V106 H{fade.x1} V100" style="fill: none; stroke: var(--theme-accent); stroke-width: 1.2px"></path>
	<text x={boundaryX} y="120" text-anchor="middle" style="fill: var(--theme-accent); font: 600 10.5px var(--font-sans)">{boundaryLabel}</text>
	<line x1="0" y1={AXIS} x2="360" y2={AXIS} style="stroke: var(--theme-foreground)"></line>
	{#each TICKS as ma (ma)}
		<line x1={x(ma)} y1={AXIS} x2={x(ma)} y2={AXIS + 4} style="stroke: var(--theme-foreground)"></line>
		<text x={x(ma)} y={AXIS + 15} text-anchor="middle" style="fill: var(--theme-muted); font: 9.5px var(--font-serif)">{formatDate(-ma * 1_000_000, $currentLocale, false)}</text>
	{/each}
</svg>
