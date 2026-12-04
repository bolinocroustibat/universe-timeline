<script lang="ts">
import { MAX_ZOOM_LEVEL, ZOOM_SCALES } from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { yearsPerPixel } from "#lib/stores/viewportStore.js"
import { zoomLevel } from "#lib/stores/zoomStore.js"
import {
	formatTimelineScale,
	formatZoomTierLabel,
} from "#lib/utils/formatters.js"

const RULER_WIDTH_PX = 150

const labels = {
	zoomIn: { en: "Zoom in", fr: "Zoomer" },
	zoomOut: { en: "Zoom out", fr: "Dézoomer" },
	zoomLevel: { en: "Zoom level", fr: "Niveau de zoom" },
}

// One tick per level; the first level of each tick tier (universe, 100 Ma, …) is longer
const rulerTicks = ZOOM_SCALES.map((scale, index) => ({
	level: scale.level,
	x: ((scale.level - 1) / (MAX_ZOOM_LEVEL - 1)) * (RULER_WIDTH_PX - 1),
	isTierStart: index === 0 || ZOOM_SCALES[index - 1].tierId !== scale.tierId,
}))

const markerX = $derived(
	(($zoomLevel - 1) / (MAX_ZOOM_LEVEL - 1)) * (RULER_WIDTH_PX - 1),
)
const tierLabel = $derived(
	formatZoomTierLabel(
		ZOOM_SCALES.find((scale) => scale.level === $zoomLevel)?.tierId ?? "",
		$currentLocale,
	),
)
const scaleLabel = $derived(formatTimelineScale($yearsPerPixel, $currentLocale))

function dispatchZoomRequest(newZoomLevel: number) {
	window.dispatchEvent(
		new CustomEvent("zoom-request", {
			detail: { zoomLevel: newZoomLevel },
		}),
	)
}

function decreaseZoom() {
	dispatchZoomRequest(Math.max(1, $zoomLevel - 1))
}

function increaseZoom() {
	dispatchZoomRequest(Math.min(MAX_ZOOM_LEVEL, $zoomLevel + 1))
}

function handleSliderInput(e: Event) {
	const value = Number((e.currentTarget as HTMLInputElement).value)
	dispatchZoomRequest(value)
}
</script>

<div class="flex items-center gap-3">
	{#if scaleLabel}
		<span class="hidden md:inline font-serif text-[13px] text-foreground whitespace-nowrap">
			{scaleLabel}
		</span>
		<span class="hidden md:inline w-px h-5 bg-border" aria-hidden="true"></span>
	{/if}

	<button
		onclick={decreaseZoom}
		class="w-7 h-7 flex items-center justify-center border border-foreground text-foreground cursor-pointer transition-colors enabled:hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
		disabled={$zoomLevel <= 1}
		aria-label={labels.zoomOut[$currentLocale]}
	>
		−
	</button>

	<!-- Graduated ruler; a transparent native range input on top keeps drag + keyboard support -->
	<div class="relative h-[22px]" style:width="{RULER_WIDTH_PX}px" title={tierLabel}>
		<div class="absolute left-0 top-[6px] h-px w-full bg-foreground" aria-hidden="true"></div>
		{#each rulerTicks as tick (tick.level)}
			<div
				class="absolute top-[6px] w-px bg-foreground"
				class:h-[9px]={tick.isTierStart}
				class:h-1={!tick.isTierStart}
				style:left="{tick.x}px"
				aria-hidden="true"
			></div>
		{/each}
		<input
			type="range"
			min={1}
			max={MAX_ZOOM_LEVEL}
			step={1}
			value={$zoomLevel}
			oninput={handleSliderInput}
			aria-label={labels.zoomLevel[$currentLocale]}
			aria-valuetext="{$zoomLevel} / {MAX_ZOOM_LEVEL} — {tierLabel}"
			class="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
		/>
		<div
			class="absolute top-0 h-[18px] w-[3px] -translate-x-px bg-accent pointer-events-none peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
			style:left="{markerX}px"
			aria-hidden="true"
		></div>
	</div>

	<button
		onclick={increaseZoom}
		class="w-7 h-7 flex items-center justify-center border border-foreground text-foreground cursor-pointer transition-colors enabled:hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
		disabled={$zoomLevel >= MAX_ZOOM_LEVEL}
		aria-label={labels.zoomIn[$currentLocale]}
	>
		+
	</button>

	<span class="font-serif text-[13px] text-foreground whitespace-nowrap tabular-nums" aria-hidden="true">
		zoom <b class="font-semibold">{$zoomLevel}</b> / {MAX_ZOOM_LEVEL}
	</span>
</div>
