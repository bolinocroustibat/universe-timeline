<svelte:options namespace="svg" />

<script lang="ts">
/** An event card in a help figure, washed with its ink like EventCard's, and its talon. */
interface Props {
	x: number
	y: number
	width: number
	height: number
	ink: number
	/** Where the talon leaves the card's bottom edge, and how far down it goes */
	talonX?: number
	talonTo?: number
}

let { x, y, width, height, ink, talonX, talonTo }: Props = $props()

const inkColor = $derived(`var(--ink-${ink})`)
</script>

{#if talonX !== undefined && talonTo !== undefined}
	<line x1={talonX} y1={y + height} x2={talonX} y2={talonTo} style="stroke: {inkColor}; stroke-width: 2px"></line>
{/if}
<rect
	{x}
	{y}
	{width}
	{height}
	style="fill: color-mix(in srgb, {inkColor} 16%, var(--theme-surface-raised)); stroke: {inkColor}; stroke-width: 1px"
></rect>
