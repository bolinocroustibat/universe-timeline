<script lang="ts">
import {
	getZoomScale,
	MAX_ZOOM_LEVEL,
	ZOOM_SCALES,
} from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { yearsPerPixel } from "#lib/stores/viewportStore.js"
import { zoomLevel } from "#lib/stores/zoomStore.js"
import {
	formatTimelineScale,
	formatZoomTierLabel,
	getTimelineScaleBar,
} from "#lib/utils/formatters.js"

// Engraved wedge: thin at "Universe", thick at "Centuries" (more detail to the right)
const WEDGE_WIDTH_PX = 220
const WEDGE_HEIGHT_PX = 16
const WEDGE_HATCH_STEP_PX = 4

const labels = {
	zoomIn: { en: "Zoom in", fr: "Zoomer" },
	zoomOut: { en: "Zoom out", fr: "Dézoomer" },
	zoomLevel: { en: "Zoom level", fr: "Niveau de zoom" },
}

function levelToX(level: number): number {
	return ((level - 1) / (MAX_ZOOM_LEVEL - 1)) * WEDGE_WIDTH_PX
}

/** Height of the wedge's slanted top edge at `x`, measured from its base. */
function wedgeTopY(x: number): number {
	return WEDGE_HEIGHT_PX - ((WEDGE_HEIGHT_PX - 1) * x) / WEDGE_WIDTH_PX
}

const wedgePath = `M0 ${WEDGE_HEIGHT_PX} L${WEDGE_WIDTH_PX} ${WEDGE_HEIGHT_PX} L${WEDGE_WIDTH_PX} 1 Z`

// Vertical engraving lines filling the wedge
const hatchLines = Array.from(
	{ length: Math.floor(WEDGE_WIDTH_PX / WEDGE_HATCH_STEP_PX) - 1 },
	(_, index) => {
		const x = (index + 1) * WEDGE_HATCH_STEP_PX
		return { x, topY: wedgeTopY(x) }
	},
)

// One tick per level under the wedge; the first level of each tier is longer
const levelTicks = ZOOM_SCALES.map((scale, index) => ({
	level: scale.level,
	x: levelToX(scale.level),
	isTierStart: index === 0 || ZOOM_SCALES[index - 1].tierId !== scale.tierId,
}))

const lensX = $derived(levelToX($zoomLevel))
// Keep the tier name under the lens without running past the wedge ends
const tierLabelX = $derived(Math.min(Math.max(lensX, 60), WEDGE_WIDTH_PX - 60))
const tierLabel = $derived(
	formatZoomTierLabel(getZoomScale($zoomLevel).tierId, $currentLocale),
)
const scaleLabel = $derived(formatTimelineScale($yearsPerPixel, $currentLocale))
// Cartographer's scale bar: a round duration, its length following the zoom, drawn as
// four alternating ink and paper segments
const scaleBar = $derived(getTimelineScaleBar($yearsPerPixel, $currentLocale))
const SCALE_BAR_SEGMENTS = 4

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
	{#if scaleBar}
		<div
			class="hidden md:flex items-center gap-2 text-foreground"
			role="img"
			aria-label={scaleLabel}
			title={scaleLabel}
		>
			<svg width={scaleBar.widthPx + 1} height="14" class="overflow-visible" aria-hidden="true">
				{#each { length: SCALE_BAR_SEGMENTS }, i}
					<rect
						x={0.5 + (i * scaleBar.widthPx) / SCALE_BAR_SEGMENTS}
						y="4.5"
						width={scaleBar.widthPx / SCALE_BAR_SEGMENTS}
						height="5"
						fill={i % 2 === 0 ? "currentColor" : "var(--theme-background)"}
						stroke="currentColor"
						stroke-width="1"
					/>
				{/each}
				<!-- End ticks, as on a map's scale -->
				<line x1="0.5" y1="1.5" x2="0.5" y2="12.5" stroke="currentColor" />
				<line x1={scaleBar.widthPx + 0.5} y1="1.5" x2={scaleBar.widthPx + 0.5} y2="12.5" stroke="currentColor" />
			</svg>
			<span class="font-serif text-[13px] whitespace-nowrap">{scaleBar.label}</span>
		</div>
		<span class="hidden md:inline w-px h-5 bg-border" aria-hidden="true"></span>
	{/if}

	<!-- Zoom out: an engraved magnifying glass with a minus -->
	<button
		onclick={decreaseZoom}
		class="zoom-end-button"
		disabled={$zoomLevel <= 1}
		aria-label={labels.zoomOut[$currentLocale]}
		title={labels.zoomOut[$currentLocale]}
	>
		<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
			<circle cx="10" cy="10" r="7" stroke-width="1.3" />
			<path d="M5.6 8.2 A4.8 4.8 0 0 1 8.2 5.6" stroke-width="0.8" />
			<path d="M15.2 15.2 L20.5 20.5" stroke-width="2.8" />
			<path d="M7 10 H13" stroke-width="1.4" />
		</svg>
	</button>

	<!-- Engraved wedge with a vermilion lens; a transparent native range input on top keeps drag + keyboard support -->
	<div class="relative h-[42px]" style:width="{WEDGE_WIDTH_PX}px">
		<svg
			class="absolute left-0 top-[5px] overflow-visible text-foreground"
			width={WEDGE_WIDTH_PX}
			height={WEDGE_HEIGHT_PX + 6}
			aria-hidden="true"
		>
			<defs>
				<clipPath id="zoom-wedge-travelled">
					<rect x="0" y="0" width={lensX} height={WEDGE_HEIGHT_PX} />
				</clipPath>
			</defs>
			<path d={wedgePath} class="fill-surface-raised" />
			<g class="opacity-35" stroke="currentColor" stroke-width="0.9">
				{#each hatchLines as line (line.x)}
					<line x1={line.x} y1={WEDGE_HEIGHT_PX} x2={line.x} y2={line.topY} />
				{/each}
			</g>
			<!-- The way travelled so far, inked in vermilion -->
			<g clip-path="url(#zoom-wedge-travelled)" class="text-accent">
				<path d={wedgePath} fill="currentColor" fill-opacity="0.18" />
				<g stroke="currentColor" stroke-width="0.9">
					{#each hatchLines as line (line.x)}
						<line x1={line.x} y1={WEDGE_HEIGHT_PX} x2={line.x} y2={line.topY} />
					{/each}
				</g>
			</g>
			<path d={wedgePath} fill="none" stroke="currentColor" stroke-width="1" stroke-linejoin="round" />
			{#each levelTicks as tick (tick.level)}
				<line
					x1={tick.x}
					y1={WEDGE_HEIGHT_PX + 1}
					x2={tick.x}
					y2={WEDGE_HEIGHT_PX + (tick.isTierStart ? 5 : 3)}
					stroke="currentColor"
					stroke-width="1"
				/>
			{/each}
		</svg>
		<input
			type="range"
			min={1}
			max={MAX_ZOOM_LEVEL}
			step={1}
			value={$zoomLevel}
			oninput={handleSliderInput}
			aria-label={labels.zoomLevel[$currentLocale]}
			aria-valuetext="{$zoomLevel} / {MAX_ZOOM_LEVEL} — {tierLabel}"
			class="peer absolute inset-x-0 top-0 z-10 h-[28px] w-full cursor-grab active:cursor-grabbing opacity-0"
		/>
		<div
			class="zoom-lens pointer-events-none absolute top-px flex h-6 w-6 -translate-x-1/2 items-center justify-center rounded-full border-2 border-accent bg-surface-raised font-serif text-[11px] font-semibold text-accent tabular-nums peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
			style:left="{lensX}px"
			aria-hidden="true"
		>
			{$zoomLevel}
		</div>
		<div
			class="pointer-events-none absolute top-[28px] -translate-x-1/2 font-serif italic text-[11px] leading-none text-accent whitespace-nowrap"
			style:left="{tierLabelX}px"
			aria-hidden="true"
		>
			{tierLabel}
		</div>
	</div>

	<!-- Zoom in: an engraved magnifying glass with a plus -->
	<button
		onclick={increaseZoom}
		class="zoom-end-button"
		disabled={$zoomLevel >= MAX_ZOOM_LEVEL}
		aria-label={labels.zoomIn[$currentLocale]}
		title={labels.zoomIn[$currentLocale]}
	>
		<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
			<circle cx="10" cy="10" r="7" stroke-width="1.3" />
			<path d="M5.6 8.2 A4.8 4.8 0 0 1 8.2 5.6" stroke-width="0.8" />
			<path d="M15.2 15.2 L20.5 20.5" stroke-width="2.8" />
			<path d="M7 10 H13 M10 7 V13" stroke-width="1.4" />
		</svg>
	</button>
</div>

<style>
	.zoom-end-button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		color: var(--theme-foreground);
		cursor: pointer;
		transition:
			color 0.15s ease,
			transform 0.15s ease;
	}

	.zoom-end-button:enabled:hover {
		color: var(--theme-accent);
		transform: scale(1.12);
	}

	.zoom-end-button:disabled {
		opacity: 0.3;
		cursor: not-allowed;
	}

	.zoom-end-button:focus {
		outline: none;
	}

	.zoom-end-button:focus-visible {
		box-shadow: 0 0 0 2px var(--theme-accent);
	}

	.zoom-lens {
		box-shadow: var(--theme-card-shadow);
		transition: left 0.15s ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.zoom-end-button,
		.zoom-lens {
			transition: none;
		}
	}
</style>
