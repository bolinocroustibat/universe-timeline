<script lang="ts" module>
/** One shape of the help legend, drawn small on its own stretch of the time axis. */
export type LegendGlyphKind = "point" | "bell" | "wall" | "interval" | "period"
</script>

<script lang="ts">
import HelpCard from "#lib/components/help/HelpCard.svelte"
import HelpHill from "#lib/components/help/HelpHill.svelte"

interface Props {
	kind: LegendGlyphKind
}

let { kind }: Props = $props()

const AXIS = 46
const HILL = 16
const id = $props.id()

const tint = (color: string): string =>
	`color-mix(in srgb, ${color} var(--theme-period-tint), var(--theme-background))`
const CRYOGENIAN = "#FECC5C"
const EDIACARAN = "#FED96A"
</script>

<svg class="h-[52px] w-24 shrink-0" viewBox="0 0 96 52" aria-hidden="true">
	{#if kind === "period"}
		<defs>
			<linearGradient id="help-fade-{id}">
				<stop offset="0" stop-color={tint(CRYOGENIAN)}></stop>
				<stop offset="1" stop-color={tint(EDIACARAN)}></stop>
			</linearGradient>
		</defs>
		<rect x="0" y="10" width="38" height="26" style="fill: {tint(CRYOGENIAN)}"></rect>
		<rect x="38" y="10" width="20" height="26" fill="url(#help-fade-{id})"></rect>
		<rect x="58" y="10" width="38" height="26" style="fill: {tint(EDIACARAN)}"></rect>
		<rect x="0.5" y="10.5" width="95" height="25" style="fill: none; stroke: var(--theme-foreground)"></rect>
	{:else}
		<line x1="0" y1={AXIS} x2="96" y2={AXIS} style="stroke: var(--theme-foreground)"></line>
		{#if kind === "point"}
			<HelpCard x={22} y={4} width={52} height={13} ink={0} talonX={48} talonTo={AXIS} />
		{:else if kind === "bell"}
			<HelpHill x0={26} x1={70} coreX0={48} coreX1={48} axisY={AXIS} height={HILL} ink={1} />
			<HelpCard x={22} y={4} width={52} height={13} ink={1} talonX={48} talonTo={AXIS - HILL} />
		{:else if kind === "wall"}
			<HelpHill x0={14} x1={90} coreX0={14} coreX1={70} axisY={AXIS} height={HILL} ink={2} startFixed />
			<HelpCard x={22} y={4} width={52} height={13} ink={2} talonX={44} talonTo={AXIS - HILL} />
		{:else if kind === "interval"}
			<HelpHill x0={4} x1={92} coreX0={40} coreX1={56} axisY={AXIS} height={HILL} ink={4} />
			<HelpCard x={4} y={8} width={88} height={13} ink={4} talonX={48} talonTo={AXIS - HILL} />
		{/if}
	{/if}
</svg>
