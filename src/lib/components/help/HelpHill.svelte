<svelte:options namespace="svg" />

<script lang="ts">
import { EVENT_HATCH_ANGLES_DEG } from "#lib/constants/index.js"
import { buildEventHillPath } from "#lib/utils/eventHill.js"

/** A hatched event hill, drawn like EventCard's, its base on the axis at `axisY`. */
interface Props {
	x0: number
	x1: number
	coreX0: number
	coreX1: number
	axisY: number
	height: number
	ink: number
	startFixed?: boolean
	endFixed?: boolean
}

let {
	x0,
	x1,
	coreX0,
	coreX1,
	axisY,
	height,
	ink,
	startFixed = false,
	endFixed = false,
}: Props = $props()

const id = $props.id()
const inkColor = $derived(`var(--ink-${ink})`)
const angle = $derived(
	EVENT_HATCH_ANGLES_DEG[ink % EVENT_HATCH_ANGLES_DEG.length],
)
const path = $derived(
	buildEventHillPath({
		width: x1 - x0,
		height,
		coreLeft: coreX0 - x0,
		coreRight: coreX1 - x0,
		startFixed,
		endFixed,
	}),
)
</script>

<defs>
	<pattern id="help-hatch-{id}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate({angle})">
		<rect width="1" height="4" style="fill: {inkColor}"></rect>
	</pattern>
</defs>
<g transform="translate({x0} {axisY - height})">
	<path d={path} style="fill: color-mix(in srgb, {inkColor} 22%, transparent)"></path>
	<path d={path} fill="url(#help-hatch-{id})" style="stroke: {inkColor}; stroke-width: 1.3px; stroke-linejoin: round"></path>
</g>
