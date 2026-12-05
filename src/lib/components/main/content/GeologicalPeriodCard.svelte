<script lang="ts">
import DetailPanel from "#lib/components/main/content/DetailPanel.svelte"
import { currentLocale } from "#lib/stores/localeStore.js"
import { detailTitleFitsInContainer } from "#lib/utils/detailContentFit.js"
import {
	type GeologicalPeriodWithLayout,
	geologicalPeriodDetailFitsInline,
	getGeologicalPeriodCardGeometry,
	getGeologicalPeriodSelectionTransform,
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

const selectionTransform = $derived(
	getGeologicalPeriodSelectionTransform({
		zoneHeight,
		cardHeight: cardGeometry.height,
		bottom: cardGeometry.bottom,
		isSelected,
	}),
)

const cardWidth = $derived(spanPosition.width)
const cardHeight = $derived(cardGeometry.height)
const label = $derived(layout.name[$currentLocale])
const description = $derived(layout.description[$currentLocale])

const detailParts = $derived(
	description
		? {
				title: label,
				description,
			}
		: null,
)

const inlineDetail = $derived(
	isSelected &&
		detailParts != null &&
		geologicalPeriodDetailFitsInline(detailParts, cardWidth, cardHeight),
)

const titleFits = $derived(
	detailTitleFitsInContainer(label, cardWidth, cardHeight),
)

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
			class="absolute top-0 right-0 -left-px {restsOnZoneFloor
				? 'bottom-0'
				: '-bottom-px'} flex items-center justify-center overflow-hidden text-foreground origin-center transition-transform duration-200 ease-out motion-reduce:transition-none {isSelected
				? 'border-2 border-accent shadow-[5px_5px_0_var(--theme-offset-shadow)]'
				: 'border border-foreground'}"
			style="background-color: {tintedBackground}; transform: translateY({selectionTransform.translateY}px) scale({selectionTransform.scaleX}, {selectionTransform.scaleY});"
		>
			{#if inlineDetail && detailParts}
				<DetailPanel
					parts={detailParts}
					variant="on-media"
					class="h-full w-full overflow-y-auto p-4"
				/>
			{:else if titleFits}
				<span
					class="block w-full min-w-0 px-2 font-serif text-center whitespace-nowrap overflow-hidden text-ellipsis {layout.depth ===
					0
						? 'text-[15px] font-semibold'
						: 'text-[13px] italic'}"
				>
					{label}
				</span>
			{/if}
		</div>
	</div>
{/if}
