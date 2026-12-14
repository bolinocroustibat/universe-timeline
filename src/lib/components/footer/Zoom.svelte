<script lang="ts">
import { MediaQuery } from "svelte/reactivity"
import {
	getZoomScale,
	MAX_ZOOM_LEVEL,
	SMALL_SCREEN_MEDIA,
	ZOOM_SCALES,
} from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { yearsPerPixel } from "#lib/stores/viewportStore.js"
import { zoomLevel } from "#lib/stores/zoomStore.js"
import {
	formatTimelineScale,
	formatZoomTierLabel,
	getTimelineScaleBar,
} from "#lib/utils/scaleFormat.js"
import { screenToTimelineX } from "#lib/utils/timelineCoordinates.js"

let { onZoomRequest }: { onZoomRequest: (zoomLevel: number) => void } = $props()

// Engraved wedge: thin at "Universe", thick at "Centuries" (more detail to the right).
// Shorter on small screens, so the navigator beside it keeps its width
const WEDGE_WIDTH_PX = 260
const WEDGE_COMPACT_WIDTH_PX = 130
const WEDGE_HEIGHT_PX = 20
const WEDGE_HATCH_STEP_PX = 4

const labels = {
	zoomIn: { en: "Zoom in", fr: "Zoomer" },
	zoomOut: { en: "Zoom out", fr: "Dézoomer" },
	zoomLevel: { en: "Zoom level", fr: "Niveau de zoom" },
}

const smallScreen = new MediaQuery(SMALL_SCREEN_MEDIA, false)
const wedgeWidth = $derived(
	smallScreen.current ? WEDGE_COMPACT_WIDTH_PX : WEDGE_WIDTH_PX,
)

function levelToX(level: number): number {
	return ((level - 1) / (MAX_ZOOM_LEVEL - 1)) * wedgeWidth
}

/** Height of the wedge's slanted top edge at `x`, measured from its base. */
function wedgeTopY(x: number): number {
	return WEDGE_HEIGHT_PX - ((WEDGE_HEIGHT_PX - 1) * x) / wedgeWidth
}

const wedgePath = $derived(
	`M0 ${WEDGE_HEIGHT_PX} L${wedgeWidth} ${WEDGE_HEIGHT_PX} L${wedgeWidth} 1 Z`,
)

// Vertical engraving lines filling the wedge
const hatchLines = $derived(
	Array.from(
		{ length: Math.floor(wedgeWidth / WEDGE_HATCH_STEP_PX) - 1 },
		(_, index) => {
			const x = (index + 1) * WEDGE_HATCH_STEP_PX
			return { x, topY: wedgeTopY(x) }
		},
	),
)

// One tick per level under the wedge; the first level of each tier is longer
const levelTicks = $derived(
	ZOOM_SCALES.map((scale, index) => ({
		level: scale.level,
		x: levelToX(scale.level),
		isTierStart: index === 0 || ZOOM_SCALES[index - 1].tierId !== scale.tierId,
	})),
)

const lensX = $derived(levelToX($zoomLevel))
// The tier name and exact level are no longer printed (the scale bar under the wedge
// gives the scale, the vermilion lens the position): they stay in the tooltip and for
// screen readers
const tierLabel = $derived(
	formatZoomTierLabel(getZoomScale($zoomLevel).tierId, $currentLocale),
)
const scaleLabel = $derived(formatTimelineScale($yearsPerPixel, $currentLocale))
// Cartographer's scale bar: a round duration, its length following the zoom, drawn as
// four alternating ink and paper segments
const scaleBar = $derived(getTimelineScaleBar($yearsPerPixel, $currentLocale))
const SCALE_BAR_SEGMENTS = 4

function decreaseZoom() {
	onZoomRequest(Math.max(1, $zoomLevel - 1))
}

function increaseZoom() {
	onZoomRequest(Math.min(MAX_ZOOM_LEVEL, $zoomLevel + 1))
}

function zoomToPointer(e: PointerEvent) {
	const x = screenToTimelineX(
		e.currentTarget as HTMLElement,
		e.clientX,
		e.clientY,
	)
	const level = Math.round((x / wedgeWidth) * (MAX_ZOOM_LEVEL - 1)) + 1
	const clampedLevel = Math.min(MAX_ZOOM_LEVEL, Math.max(1, level))
	if (clampedLevel !== $zoomLevel) onZoomRequest(clampedLevel)
}

function handleWedgePointerDown(e: PointerEvent) {
	if (e.button !== 0) return
	;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
	zoomToPointer(e)
}

function handleWedgePointerMove(e: PointerEvent) {
	if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
		zoomToPointer(e)
	}
}

function handleSliderInput(e: Event) {
	const value = Number((e.currentTarget as HTMLInputElement).value)
	onZoomRequest(value)
}
</script>

<div class="flex items-center gap-3">
	<!-- Zoom out: an engraved magnifying glass with a minus -->
	<button
		onclick={decreaseZoom}
		class="zoom-end-button"
		disabled={$zoomLevel <= 1}
		aria-label={labels.zoomOut[$currentLocale]}
		title={labels.zoomOut[$currentLocale]}
	>
		<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
			<circle cx="10" cy="10" r="7" stroke-width="1.3" />
			<path d="M5.6 8.2 A4.8 4.8 0 0 1 8.2 5.6" stroke-width="0.8" />
			<path d="M15.2 15.2 L20.5 20.5" stroke-width="2.8" />
			<path d="M7 10 H13" stroke-width="1.4" />
		</svg>
	</button>

	<!-- Engraved wedge with a vermilion lens, the scale bar under it; a transparent native
	     range input on top keeps keyboard support; the wedge takes the pointer -->
	<div class="flex flex-col items-center gap-1.5">
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="relative h-[32px] touch-none cursor-grab active:cursor-grabbing"
		style:width="{wedgeWidth}px"
		title="{labels.zoomLevel[$currentLocale]} {$zoomLevel} / {MAX_ZOOM_LEVEL} — {tierLabel}"
		onpointerdown={handleWedgePointerDown}
		onpointermove={handleWedgePointerMove}
	>
		<svg
			class="absolute left-0 top-[5px] overflow-visible text-foreground"
			width={wedgeWidth}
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
			class="peer pointer-events-none absolute inset-x-0 top-0 z-10 h-[32px] w-full opacity-0"
		/>
		<!-- The lens: a vermilion ring with a dot, like a magnifying glass's lens -->
		<div
			class="zoom-lens pointer-events-none absolute top-0.5 flex h-[22px] w-[22px] -translate-x-1/2 items-center justify-center rounded-full border-2 border-accent bg-surface-raised peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
			style:left="{lensX}px"
			aria-hidden="true"
		>
			<span class="h-1.5 w-1.5 rounded-full bg-accent"></span>
		</div>
	</div>
	{#if scaleBar}
		<!-- Cartographer's scale bar, under the wedge; not on small screens, to keep the
		     navigation dock low -->
		<div
			class="hidden items-center gap-2 text-foreground large:flex"
			role="img"
			aria-label={scaleLabel}
			title={scaleLabel}
		>
			<svg width={scaleBar.widthPx + 1} height="12" class="overflow-visible" aria-hidden="true">
				{#each { length: SCALE_BAR_SEGMENTS }, i}
					<rect
						x={0.5 + (i * scaleBar.widthPx) / SCALE_BAR_SEGMENTS}
						y="3.5"
						width={scaleBar.widthPx / SCALE_BAR_SEGMENTS}
						height="5"
						fill={i % 2 === 0 ? "currentColor" : "var(--theme-background)"}
						stroke="currentColor"
						stroke-width="1"
					/>
				{/each}
				<!-- End ticks, as on a map's scale -->
				<line x1="0.5" y1="0.5" x2="0.5" y2="11.5" stroke="currentColor" />
				<line x1={scaleBar.widthPx + 0.5} y1="0.5" x2={scaleBar.widthPx + 0.5} y2="11.5" stroke="currentColor" />
			</svg>
			<span class="font-serif text-[13px] leading-none whitespace-nowrap">{scaleBar.label}</span>
		</div>
	{/if}
	</div>

	<!-- Zoom in: an engraved magnifying glass with a plus -->
	<button
		onclick={increaseZoom}
		class="zoom-end-button"
		disabled={$zoomLevel >= MAX_ZOOM_LEVEL}
		aria-label={labels.zoomIn[$currentLocale]}
		title={labels.zoomIn[$currentLocale]}
	>
		<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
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
		width: 36px;
		height: 36px;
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
