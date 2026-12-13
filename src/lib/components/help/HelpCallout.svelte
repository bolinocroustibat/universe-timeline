<svelte:options namespace="svg" />

<script lang="ts">
/** A numbered callout in a help figure: a dashed leader from (x, y) to a disc at (cx, cy). */
interface Props {
	label: string
	x: number
	y: number
	cx: number
	cy: number
}

let { label, x, y, cx, cy }: Props = $props()
</script>

<line x1={x} y1={y} x2={cx} y2={cy} style="stroke: var(--theme-muted); stroke-width: 0.8px; stroke-dasharray: 2 2"></line>
<circle {cx} {cy} r="8" style="fill: var(--theme-foreground)"></circle>
<text x={cx} y={cy + 3.5} text-anchor="middle" style="fill: var(--theme-background); font: 600 10px var(--font-sans)">{label}</text>
