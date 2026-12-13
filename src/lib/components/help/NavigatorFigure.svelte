<script lang="ts">
import HelpCallout from "#lib/components/help/HelpCallout.svelte"
import HelpCard from "#lib/components/help/HelpCard.svelte"
import HelpHill from "#lib/components/help/HelpHill.svelte"
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * The navigation dock in a help figure: the navigator (the whole of history, with its
 * landmarks), its window, the zoom buttons, and the window magnified into the view.
 */

const TRACK_TOP = 22
const TRACK_BOTTOM = 44
const TRACK_WIDTH = 300
const THUMB = { x0: 236, x1: 262 }
const VIEW_TOP = 74
const VIEW_BOTTOM = 170
const VIEW_AXIS = 152
const HILL = 14
const LANDMARKS = [6, 70, 140, 214, 292]
const MINOR_TICKS = [30, 60, 90, 120, 150, 180, 210, 240, 270]

const labels = {
	start: { en: "Big Bang", fr: "Big Bang" },
	end: { en: "today", fr: "aujourd'hui" },
}
</script>

<svg class="block h-auto w-full" viewBox="-6 0 384 178" aria-hidden="true">
	<rect x="0" y={TRACK_TOP} width={TRACK_WIDTH} height={TRACK_BOTTOM - TRACK_TOP} style="fill: var(--theme-surface); stroke: var(--theme-foreground)"></rect>
	{#each MINOR_TICKS as tickX (tickX)}
		<line x1={tickX} y1={TRACK_BOTTOM - 5} x2={tickX} y2={TRACK_BOTTOM} style="stroke: var(--theme-muted)"></line>
	{/each}
	{#each LANDMARKS as landmarkX (landmarkX)}
		<circle cx={landmarkX} cy={(TRACK_TOP + TRACK_BOTTOM) / 2} r="3" style="fill: var(--theme-muted)"></circle>
	{/each}
	<rect
		x={THUMB.x0}
		y={TRACK_TOP - 4}
		width={THUMB.x1 - THUMB.x0}
		height={TRACK_BOTTOM - TRACK_TOP + 8}
		style="fill: color-mix(in srgb, var(--theme-accent) 22%, transparent); stroke: var(--theme-accent); stroke-width: 2px"
	></rect>
	<text x="2" y={TRACK_BOTTOM + 13} style="fill: var(--theme-muted); font: 9px var(--font-sans)">{labels.start[$currentLocale]}</text>
	<text x="232" y={TRACK_BOTTOM + 13} text-anchor="end" style="fill: var(--theme-muted); font: 9px var(--font-sans)">{labels.end[$currentLocale]}</text>

	<rect x="310" y={TRACK_TOP} width="62" height={TRACK_BOTTOM - TRACK_TOP} style="fill: var(--theme-surface); stroke: var(--theme-foreground)"></rect>
	<line x1="330" y1={TRACK_TOP} x2="330" y2={TRACK_BOTTOM} style="stroke: var(--theme-foreground)"></line>
	<line x1="352" y1={TRACK_TOP} x2="352" y2={TRACK_BOTTOM} style="stroke: var(--theme-foreground)"></line>
	<text x="320" y={TRACK_BOTTOM - 6} text-anchor="middle" style="fill: var(--theme-foreground); font: 14px var(--font-sans)">−</text>
	<text x="341" y={TRACK_BOTTOM - 7} text-anchor="middle" style="fill: var(--theme-muted); font: 10px var(--font-sans)">12</text>
	<text x="362" y={TRACK_BOTTOM - 6} text-anchor="middle" style="fill: var(--theme-foreground); font: 14px var(--font-sans)">+</text>

	<path
		d="M{THUMB.x0} {TRACK_BOTTOM + 4} L0 {VIEW_TOP} M{THUMB.x1} {TRACK_BOTTOM + 4} L372 {VIEW_TOP}"
		style="fill: none; stroke: var(--theme-accent); stroke-width: 1px; stroke-dasharray: 3 3"
	></path>
	<rect x="0" y={VIEW_TOP} width="372" height={VIEW_BOTTOM - VIEW_TOP} style="fill: var(--theme-background); stroke: var(--theme-foreground)"></rect>
	<line x1="0" y1={VIEW_AXIS} x2="372" y2={VIEW_AXIS} style="stroke: var(--theme-foreground)"></line>
	<HelpHill x0={40} x1={150} coreX0={70} coreX1={112} axisY={VIEW_AXIS} height={HILL} ink={3} />
	<HelpCard x={50} y={104} width={82} height={14} ink={3} talonX={91} talonTo={VIEW_AXIS - HILL} />
	<HelpHill x0={196} x1={244} coreX0={220} coreX1={220} axisY={VIEW_AXIS} height={HILL} ink={1} />
	<HelpCard x={180} y={90} width={80} height={14} ink={1} talonX={220} talonTo={VIEW_AXIS - HILL} />
	<HelpCard x={282} y={110} width={76} height={14} ink={2} talonX={320} talonTo={VIEW_AXIS} />

	<HelpCallout label="A" x={60} y={TRACK_TOP} cx={60} cy={8} />
	<HelpCallout label="B" x={249} y={TRACK_TOP - 4} cx={268} cy={6} />
	<HelpCallout label="C" x={341} y={TRACK_TOP} cx={341} cy={8} />
	<HelpCallout label="D" x={16} y={VIEW_TOP + 2} cx={16} cy={VIEW_TOP + 14} />
</svg>
