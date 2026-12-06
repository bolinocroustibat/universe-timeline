<script lang="ts">
import {
	getZoomScale,
	MIN_MINOR_LABEL_SPACING_PX,
	TIME_CONSTANTS,
	TIMELINE_AXIS_BOTTOM_PX,
	TIMELINE_MAJOR_TICK_HEIGHT_PX,
	TIMELINE_MINOR_TICK_HEIGHT_PX,
} from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { TimelineTick } from "#lib/types/index.js"
import { formatDate } from "#lib/utils/formatters.js"
import { getNeatlineSegments } from "#lib/utils/timelineNeatline.js"

interface Props {
	zoomLevel: number
	viewportWidth: number
	viewportYearSpan: number
	yearsPerPixel: number
	leftEdgeYear: number
	rightEdgeYear: number
}

let {
	zoomLevel,
	viewportWidth,
	viewportYearSpan,
	yearsPerPixel,
	leftEdgeYear,
	rightEdgeYear,
}: Props = $props()

// Calculate years per major tick based on zoom level
const currentScale = $derived(getZoomScale(zoomLevel))
const majorTickInterval: number = $derived(currentScale.majorTickInterval)
const minorTickInterval: number = $derived(currentScale.minorTickInterval)
const minorLabelSpacingPx = $derived(
	yearsPerPixel > 0 ? minorTickInterval / yearsPerPixel : 0,
)
const showMinorLabels = $derived(
	minorLabelSpacingPx >= MIN_MINOR_LABEL_SPACING_PX,
)

// Generate visible major ticks based on current year position
const visibleMajorTicks: TimelineTick[] = $derived(
	(() => {
		const visibleYearSpan = viewportYearSpan + majorTickInterval * 2 // Add buffer

		const startMajorTick = Math.floor(leftEdgeYear / majorTickInterval)
		const endMajorTick = Math.ceil(
			(leftEdgeYear + visibleYearSpan) / majorTickInterval,
		)

		const ticks = Array.from(
			{ length: endMajorTick - startMajorTick },
			(_, i) => {
				const majorTickYear = (startMajorTick + i) * majorTickInterval
				const position = (majorTickYear - leftEdgeYear) / yearsPerPixel

				// Only include ticks that are within the timeline boundaries
				if (
					majorTickYear >= TIME_CONSTANTS.START_YEAR &&
					majorTickYear <= TIME_CONSTANTS.END_YEAR
				) {
					return {
						year: majorTickYear,
						position,
					} satisfies TimelineTick
				}
				return null
			},
		).filter((tick): tick is TimelineTick => tick !== null)

		return ticks
	})(),
)

// The neatline's graduated bands, inked every other major interval
const neatlineSegments = $derived(
	getNeatlineSegments({
		leftEdgeYear,
		yearsPerPixel,
		majorTickInterval,
		viewportWidth,
		startYear: TIME_CONSTANTS.START_YEAR,
		endYear: TIME_CONSTANTS.END_YEAR,
	}),
)

// Generate visible minor ticks based on current year position
const visibleMinorTicks: TimelineTick[] = $derived(
	(() => {
		const visibleYearSpan = viewportYearSpan + minorTickInterval * 2 // Add buffer

		const startMinorTick = Math.floor(leftEdgeYear / minorTickInterval)
		const endMinorTick = Math.ceil(
			(leftEdgeYear + visibleYearSpan) / minorTickInterval,
		)

		return Array.from({ length: endMinorTick - startMinorTick }, (_, i) => {
			const minorTickYear = (startMinorTick + i) * minorTickInterval
			const position = (minorTickYear - leftEdgeYear) / yearsPerPixel

			// Only include ticks that are within the timeline boundaries
			// AND are not major ticks (to avoid duplicates)
			if (
				minorTickYear >= TIME_CONSTANTS.START_YEAR &&
				minorTickYear <= TIME_CONSTANTS.END_YEAR &&
				minorTickYear % majorTickInterval !== 0
			) {
				return {
					year: minorTickYear,
					position,
				} satisfies TimelineTick
			}
			return null
		}).filter((tick): tick is TimelineTick => tick !== null)
	})(),
)
</script>

<div class="absolute inset-0 pointer-events-none overflow-hidden z-0">
	<!-- Dotted major guide lines, from the top down to the axis -->
	{#each visibleMajorTicks as tick (tick.year)}
		<div
			class="absolute top-0 w-0 border-l border-dotted border-tick"
			style="transform: translateX({tick.position}px); bottom: {TIMELINE_AXIS_BOTTOM_PX}px;"
		></div>
	{/each}

	<!-- Neatline: graduated bands along the top and bottom edges, each closed by the
	     frame's inner line (the outer line is the frame around the timeline, in Main) -->
	{#each ["top-0 border-b", "bottom-0 border-t"] as edge (edge)}
		<div
			class="absolute inset-x-0 {edge} border-foreground"
			style="height: calc(var(--neatline-band) + 1px);"
		>
			{#each neatlineSegments as segment}
				<div
					class="absolute inset-y-0 bg-foreground"
					style="transform: translateX({segment.x}px); width: {segment.width}px;"
				></div>
			{/each}
		</div>
	{/each}

	<!-- Time axis -->
	<div
		class="absolute inset-x-0 h-px bg-foreground"
		style="bottom: {TIMELINE_AXIS_BOTTOM_PX}px;"
	></div>

	<!-- Minor ticks hang below the axis -->
	{#each visibleMinorTicks as tick (tick.year)}
		<div
			class="absolute w-px bg-foreground"
			style="transform: translateX({tick.position}px); bottom: {TIMELINE_AXIS_BOTTOM_PX - TIMELINE_MINOR_TICK_HEIGHT_PX}px; height: {TIMELINE_MINOR_TICK_HEIGHT_PX}px;"
		></div>
		{#if showMinorLabels}
			<div
				class="absolute -translate-x-1/2 font-serif text-[11px] leading-none text-muted text-center whitespace-nowrap"
				style="left: {tick.position}px; bottom: calc(var(--neatline-band) + 3px);"
			>
				{formatDate(tick.year, $currentLocale, false)}
			</div>
		{/if}
	{/each}

	<!-- Major ticks and labels -->
	{#each visibleMajorTicks as tick (tick.year)}
		<div
			class="absolute w-px bg-foreground"
			style="transform: translateX({tick.position}px); bottom: {TIMELINE_AXIS_BOTTOM_PX - TIMELINE_MAJOR_TICK_HEIGHT_PX}px; height: {TIMELINE_MAJOR_TICK_HEIGHT_PX}px;"
		></div>
		<div
			class="absolute -translate-x-1/2 font-serif text-[13px] leading-none text-foreground text-center whitespace-nowrap"
			style="left: {tick.position}px; bottom: calc(var(--neatline-band) + 3px);"
		>
			{formatDate(tick.year, $currentLocale, false)}
		</div>
	{/each}
</div>
