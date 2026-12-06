<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import {
	type GeologicalPeriodWithLayout,
	geologicalPeriodTitleFits,
	getGeologicalPeriodCardGeometry,
	getGeologicalPeriodStartFadeWidth,
} from "#lib/utils/geologicalPeriodLayout.js"
import { bindPointerClick } from "#lib/utils/pointerClickOrDrag.js"
import { getClampedSpanPosition } from "#lib/utils/spanPosition.js"

interface Props {
	layout: GeologicalPeriodWithLayout
	zoneHeight: number
	leftEdgeYear: number
	rightEdgeYear: number
	yearsPerPixel: number
	isTopCard: boolean
	onCardClick: (geologicalPeriodId: number) => void
}

let {
	layout,
	zoneHeight,
	leftEdgeYear,
	rightEdgeYear,
	yearsPerPixel,
	isTopCard,
	onCardClick,
}: Props = $props()

const spanPosition = $derived(
	getClampedSpanPosition({
		start: layout.start,
		end: layout.end,
		leftEdgeYear,
		rightEdgeYear,
		yearsPerPixel,
	}),
)

// Flat tint of the period's color on the paper (strength set per theme in app.css)
const tintedBackground = $derived(
	`color-mix(in srgb, ${layout.color || "#3d4558"} var(--theme-period-tint), var(--theme-background))`,
)

const isVisible = $derived(
	layout.end >= leftEdgeYear && layout.start <= rightEdgeYear,
)

const cardGeometry = $derived(
	getGeologicalPeriodCardGeometry({
		depth: layout.depth,
		zoneHeight,
		isSelected: isTopCard,
		hasVisibleDescendants: layout.hasVisibleDescendants,
	}),
)

const isSelected = $derived(isTopCard)

const cardWidth = $derived(spanPosition.width)
const cardHeight = $derived(cardGeometry.height)
const label = $derived(layout.name[$currentLocale])

const tintOf = (color: string | undefined): string =>
	`color-mix(in srgb, ${color || "#3d4558"} var(--theme-period-tint), var(--theme-background))`

// Uncertain start: the previous period's colour fades into this one across the boundary
const startFadeWidth = $derived(
	getGeologicalPeriodStartFadeWidth({
		start: layout.start,
		startUncertainty: layout.startUncertainty,
		leftEdgeYear,
		yearsPerPixel,
		hasLeftNeighbour: layout.leftGeologicalPeriod !== null,
	}),
)
const startFade = $derived(
	startFadeWidth && layout.leftGeologicalPeriod
		? `linear-gradient(to right, ${tintOf(layout.leftGeologicalPeriod.color)}, ${tintedBackground})`
		: null,
)

// The name shows wherever one line of it fits; its size follows the level (eons larger)
const titleFits = $derived(geologicalPeriodTitleFits(cardWidth, cardHeight))

// Bands at the bottom of the periods zone (no row below to share a border with)
const restsOnZoneFloor = $derived(cardGeometry.bottom <= 0)

function handleKeydown(e: KeyboardEvent) {
	if (e.key === "Enter" || e.key === " ") {
		e.preventDefault()
		onCardClick(layout.id)
	}
}
</script>

{#if isVisible && cardHeight > 0}
	<div
		data-geological-period-card
		class="absolute overflow-visible cursor-pointer focus:outline-none focus-visible:z-[1001]"
		style="left: {spanPosition.x}px; width: {spanPosition.width}px; bottom: {cardGeometry.bottom}px; height: {cardHeight}px; z-index: {cardGeometry.zIndex};"
		title={label}
		role="button"
		aria-label={label}
		aria-pressed={isSelected}
		tabindex="0"
		use:bindPointerClick={() => onCardClick(layout.id)}
		onkeydown={handleKeydown}
	>
		<!-- -1px offsets let neighbouring borders overlap into a single ink line. The
		     bottom row keeps its own bottom border: the zone clips anything below it. -->
		<div
			class="paper-grain absolute top-0 right-0 -left-px {restsOnZoneFloor
				? 'bottom-0'
				: '-bottom-px'} flex items-center justify-center overflow-hidden text-foreground border border-foreground"
			style="background-color: {tintedBackground};"
		>
			<!-- Map lettering: names in spaced capitals, like regions on an atlas map; eons
			     larger and bolder than the levels below -->
			{#if titleFits}
				<span
					class="block w-full min-w-0 px-2 font-serif text-center uppercase whitespace-nowrap overflow-hidden text-ellipsis {layout.depth ===
					0
						? 'text-[14px] font-semibold tracking-[0.2em]'
						: 'text-[11px] tracking-[0.14em]'}"
				>
					{label}
				</span>
			{/if}
		</div>
		{#if startFadeWidth && startFade}
			<!-- Across the uncertain boundary, over both borders, between the row's top and bottom lines -->
			<div
				class="absolute top-px pointer-events-none {restsOnZoneFloor
					? 'bottom-px'
					: 'bottom-0'}"
				style="left: {-startFadeWidth / 2}px; width: {startFadeWidth}px; background-image: var(--theme-paper-grain), {startFade}; background-size: 200px 200px, 100% 100%;"
				aria-hidden="true"
			>
				<!-- The boundary's reference date: the outline goes on, faint, so exact
				     boundaries (full ink) still stand out -->
				<div class="period-fade-line absolute inset-y-0 left-1/2 w-0"></div>
			</div>
		{/if}
	</div>
{/if}

<style>
	.period-fade-line {
		border-left: 1px solid
			color-mix(in srgb, var(--theme-foreground) 25%, transparent);
	}
</style>
