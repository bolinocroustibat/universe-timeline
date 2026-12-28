<script lang="ts">
/**
 * The zoom instrument of the navigation dock (Zoom.svelte) in miniature, still: its two
 * magnifying glasses and its engraved wedge, the lens a third of the way. Shows the help's
 * introduction where to zoom, without a word.
 */

const WIDTH = 120
const HEIGHT = 14
const HATCH_STEP = 4
const LENS_X = WIDTH * 0.35

const id = $props.id()
const wedge = `M0 ${HEIGHT} L${WIDTH} ${HEIGHT} L${WIDTH} 1 Z`
const hatchLines = Array.from(
	{ length: Math.floor(WIDTH / HATCH_STEP) - 1 },
	(_, index) => {
		const x = (index + 1) * HATCH_STEP
		return { x, topY: HEIGHT - ((HEIGHT - 1) * x) / WIDTH }
	},
)
</script>

{#snippet magnifier(plus: boolean)}
	<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round">
		<circle cx="10" cy="10" r="7" stroke-width="1.3" />
		<path d="M5.6 8.2 A4.8 4.8 0 0 1 8.2 5.6" stroke-width="0.8" />
		<path d="M15.2 15.2 L20.5 20.5" stroke-width="2.8" />
		<path d={plus ? "M7 10 H13 M10 7 V13" : "M7 10 H13"} stroke-width="1.4" />
	</svg>
{/snippet}

<div class="flex items-center justify-center gap-2 text-foreground" aria-hidden="true">
	{@render magnifier(false)}
	<svg width={WIDTH} height={HEIGHT + 6} viewBox="-2 -4 {WIDTH + 4} {HEIGHT + 6}" class="overflow-visible">
		<defs>
			<clipPath id="help-zoom-travelled-{id}">
				<rect width={LENS_X} height={HEIGHT} />
			</clipPath>
		</defs>
		<path d={wedge} class="fill-surface-raised" />
		<g class="opacity-35" stroke="currentColor" stroke-width="0.8">
			{#each hatchLines as line (line.x)}
				<line x1={line.x} y1={HEIGHT} x2={line.x} y2={line.topY} />
			{/each}
		</g>
		<g clip-path="url(#help-zoom-travelled-{id})" class="text-accent">
			<path d={wedge} fill="currentColor" fill-opacity="0.18" />
			<g stroke="currentColor" stroke-width="0.8">
				{#each hatchLines as line (line.x)}
					<line x1={line.x} y1={HEIGHT} x2={line.x} y2={line.topY} />
				{/each}
			</g>
		</g>
		<path d={wedge} fill="none" stroke="currentColor" stroke-linejoin="round" />
		<circle cx={LENS_X} cy="5" r="7" class="fill-surface-raised stroke-accent" stroke-width="1.5" />
		<circle cx={LENS_X} cy="5" r="2" class="fill-accent" />
	</svg>
	{@render magnifier(true)}
</div>
