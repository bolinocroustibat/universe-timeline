<script lang="ts">
import { MediaQuery } from "svelte/reactivity"
import NavigatorMilestoneIcon from "#lib/components/main/NavigatorMilestoneIcon.svelte"
import {
	NAVIGATOR_MILESTONE_ICON_COMPACT_SIZE_PX,
	NAVIGATOR_MILESTONE_ICON_SIZE_PX,
	SMALL_SCREEN_MEDIA,
	TIME_CONSTANTS,
	TIMELINE_NAVIGATOR_COMPACT_HEIGHT_PX,
	TIMELINE_NAVIGATOR_COMPACT_RULER_PX,
	TIMELINE_NAVIGATOR_GRIP_BOTTOM_PX,
	TIMELINE_NAVIGATOR_GRIP_HEIGHT_PX,
	TIMELINE_NAVIGATOR_GRIP_LABEL_CLEARANCE_PX,
	TIMELINE_NAVIGATOR_GRIP_WIDTH_PX,
	TIMELINE_NAVIGATOR_HEIGHT_PX,
	TIMELINE_NAVIGATOR_MAJOR_TICK_INTERVAL,
	TIMELINE_NAVIGATOR_MINOR_TICK_INTERVAL,
	TIMELINE_NAVIGATOR_THUMB_HEIGHT_RATIO,
} from "#lib/constants/index.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { formatDate } from "#lib/utils/formatters.js"
import { POINTER_DRAG_THRESHOLD_PX } from "#lib/utils/pointerClickOrDrag.js"
import { screenToTimelineX } from "#lib/utils/timelineCoordinates.js"
import {
	buildNavigatorMilestonePositions,
	buildNavigatorTickPositions,
	computeNavigatorThumb,
	thumbLeftXToLeftEdgeYear,
	trackXToYear,
} from "#lib/utils/timelineNavigator.js"

interface Props {
	leftEdgeYear: number
	rightEdgeYear: number
	centerYear: number
	onNavigateToLeftEdgeYear: (year: number) => void
	onNavigateToCenterYear: (year: number) => void
	onTrackWidthChange: (width: number) => void
}

let {
	leftEdgeYear,
	rightEdgeYear,
	centerYear,
	onNavigateToLeftEdgeYear,
	onNavigateToCenterYear,
	onTrackWidthChange,
}: Props = $props()

// On small screens, compact: lower, without the date labels and the handle
const smallScreen = new MediaQuery(SMALL_SCREEN_MEDIA, false)
const compact = $derived(smallScreen.current)
const navigatorHeightPx = $derived(
	compact ? TIMELINE_NAVIGATOR_COMPACT_HEIGHT_PX : TIMELINE_NAVIGATOR_HEIGHT_PX,
)
const thumbHeightPx = $derived(
	compact
		? TIMELINE_NAVIGATOR_COMPACT_HEIGHT_PX - TIMELINE_NAVIGATOR_COMPACT_RULER_PX
		: TIMELINE_NAVIGATOR_HEIGHT_PX * TIMELINE_NAVIGATOR_THUMB_HEIGHT_RATIO,
)
const milestoneSizePx = $derived(
	compact
		? NAVIGATOR_MILESTONE_ICON_COMPACT_SIZE_PX
		: NAVIGATOR_MILESTONE_ICON_SIZE_PX,
)
const milestoneCenterYPx = $derived(thumbHeightPx / 2)
// The handle's stem, from the ruler down to the grip
const handleStemPx = $derived(
	TIMELINE_NAVIGATOR_HEIGHT_PX -
		TIMELINE_NAVIGATOR_GRIP_BOTTOM_PX -
		TIMELINE_NAVIGATOR_GRIP_HEIGHT_PX -
		thumbHeightPx,
)

let trackElement: HTMLDivElement | undefined = $state()
let trackWidth = $state(0)
let isDraggingThumb = $state(false)
// Gesture bookkeeping, read only by the handlers: plain variables, not state
let grabOffsetX = 0
let trackPointerStartX = 0
let trackPointerStartY = 0
let trackPointerMoved = false

let thumbGeometry = $derived(
	computeNavigatorThumb(leftEdgeYear, rightEdgeYear, trackWidth),
)
let navigatorTicks = $derived(
	buildNavigatorTickPositions(
		trackWidth,
		TIMELINE_NAVIGATOR_MAJOR_TICK_INTERVAL,
		TIMELINE_NAVIGATOR_MINOR_TICK_INTERVAL,
	),
)
let navigatorMilestones = $derived(buildNavigatorMilestonePositions(trackWidth))

/** Minimum horizontal room for one navigator date label (px). */
const MIN_NAV_LABEL_SPACING_PX = 80
// On narrow screens, label every 2nd or 5th major tick so labels don't collide
let navLabelEvery = $derived.by(() => {
	const spacing =
		navigatorTicks.major.length > 1
			? navigatorTicks.major[1].position - navigatorTicks.major[0].position
			: trackWidth
	if (spacing >= MIN_NAV_LABEL_SPACING_PX) return 1
	if (spacing * 2 >= MIN_NAV_LABEL_SPACING_PX) return 2
	return 5
})

function updateTrackWidth() {
	if (!trackElement) return

	const width = trackElement.clientWidth
	if (width !== trackWidth) {
		trackWidth = width
		onTrackWidthChange(width)
	}
}

function getPointerTrackX(clientX: number, clientY: number): number {
	if (!trackElement) return 0

	return screenToTimelineX(trackElement, clientX, clientY)
}

function clampThumbLeftX(leftX: number): number {
	const maxLeftX = Math.max(0, trackWidth - thumbGeometry.width)
	return Math.max(0, Math.min(maxLeftX, leftX))
}

function handleThumbPointerDown(e: PointerEvent) {
	if (!trackElement || e.button !== 0) return

	e.stopPropagation()
	e.preventDefault()

	isDraggingThumb = true
	grabOffsetX = getPointerTrackX(e.clientX, e.clientY) - thumbGeometry.leftX
	trackElement.setPointerCapture(e.pointerId)
	trackElement.style.cursor = "grabbing"

	window.addEventListener("pointermove", handleThumbPointerMove, {
		passive: false,
	})
	window.addEventListener("pointerup", handleThumbPointerUp)
	window.addEventListener("pointercancel", handleThumbPointerUp)
}

function handleThumbPointerMove(e: PointerEvent) {
	if (!isDraggingThumb || !trackElement || trackWidth <= 0) return

	e.preventDefault()
	e.stopPropagation()

	const pointerTrackX = getPointerTrackX(e.clientX, e.clientY)
	const targetLeftX = clampThumbLeftX(pointerTrackX - grabOffsetX)
	const year = thumbLeftXToLeftEdgeYear(
		targetLeftX,
		thumbGeometry.width,
		trackWidth,
		rightEdgeYear - leftEdgeYear,
	)
	onNavigateToLeftEdgeYear(year)
}

function handleThumbPointerUp(e: PointerEvent) {
	if (!isDraggingThumb || !trackElement) return

	e.stopPropagation()
	isDraggingThumb = false

	window.removeEventListener("pointermove", handleThumbPointerMove)
	window.removeEventListener("pointerup", handleThumbPointerUp)
	window.removeEventListener("pointercancel", handleThumbPointerUp)

	if (trackElement.hasPointerCapture(e.pointerId)) {
		trackElement.releasePointerCapture(e.pointerId)
	}
	trackElement.style.cursor = ""
}

function handleTrackPointerDown(e: PointerEvent) {
	if (!trackElement || e.button !== 0) return
	if ((e.target as Element).closest("[data-navigator-thumb]")) return

	e.stopPropagation()

	trackPointerStartX = e.clientX
	trackPointerStartY = e.clientY
	trackPointerMoved = false

	window.addEventListener("pointermove", handleTrackPointerMove)
	window.addEventListener("pointerup", handleTrackPointerUp)
	window.addEventListener("pointercancel", handleTrackPointerUp)
}

function handleTrackPointerMove(e: PointerEvent) {
	const distance = Math.hypot(
		e.clientX - trackPointerStartX,
		e.clientY - trackPointerStartY,
	)
	if (distance > POINTER_DRAG_THRESHOLD_PX) {
		trackPointerMoved = true
	}
}

function handleTrackPointerUp(e: PointerEvent) {
	window.removeEventListener("pointermove", handleTrackPointerMove)
	window.removeEventListener("pointerup", handleTrackPointerUp)
	window.removeEventListener("pointercancel", handleTrackPointerUp)

	if (trackPointerMoved || !trackElement || trackWidth <= 0) return

	e.stopPropagation()

	const pointerTrackX = getPointerTrackX(e.clientX, e.clientY)
	const year = trackXToYear(pointerTrackX, trackWidth)
	onNavigateToCenterYear(year)
}

$effect(() => {
	if (!trackElement) return

	const observer = new ResizeObserver(() => {
		updateTrackWidth()
	})
	observer.observe(trackElement)
	updateTrackWidth()

	return () => observer.disconnect()
})
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={trackElement}
	class="timeline-navigator relative flex-shrink-0 w-full overflow-hidden bg-surface touch-none cursor-pointer"
	style:height="{navigatorHeightPx}px"
	onpointerdown={handleTrackPointerDown}
>
	<!-- Ruler: line under the thumb area, ticks hanging below, labels at the bottom -->
	<div class="pointer-events-none absolute inset-0 overflow-hidden">
		<div
			class="absolute inset-x-0 h-px bg-foreground"
			style:top="{thumbHeightPx}px"
		></div>
		{#each navigatorTicks.minor as tick (tick.year)}
			<div
				class="absolute w-px h-[3px] bg-foreground/60"
				style="transform: translateX({tick.position}px); top: {thumbHeightPx}px;"
			></div>
		{/each}

		{#each navigatorTicks.major as tick (tick.year)}
			<div
				class="absolute w-px h-1.5 bg-foreground"
				style="transform: translateX({tick.position}px); top: {thumbHeightPx}px;"
			></div>
			{#if !compact && Math.round(tick.year / TIMELINE_NAVIGATOR_MAJOR_TICK_INTERVAL) % navLabelEvery === 0 && Math.abs(tick.position - thumbGeometry.centerX) >= TIMELINE_NAVIGATOR_GRIP_LABEL_CLEARANCE_PX}
				<div
					class="absolute -translate-x-1/2 font-serif text-[11px] leading-none text-muted text-center whitespace-nowrap"
					style:left="{tick.position}px"
					style:bottom="3px"
				>
					{formatDate(tick.year, $currentLocale, false)}
				</div>
			{/if}
		{/each}
	</div>

	<!-- Visible window: a vermilion frame resting on the ruler, with a handle hanging to
	     a grip among the dates; drag it to pan.
	     Its grab zone (::before) runs down the whole navigator height and a little
	     wider than the frame, so a narrow frame stays easy to catch. -->
	<div
		data-navigator-thumb
		class="absolute top-0 z-10 border-2 border-accent bg-accent/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent before:absolute before:-inset-x-2 before:-top-0.5 before:-bottom-(--thumb-hit-below) before:content-['']"
		class:cursor-grab={!isDraggingThumb}
		class:cursor-grabbing={isDraggingThumb}
		style:--thumb-hit-below="{navigatorHeightPx - thumbHeightPx}px"
		style:left="{thumbGeometry.leftX}px"
		style:width="{thumbGeometry.width}px"
		style:height="{thumbHeightPx}px"
		role="slider"
		tabindex="0"
		aria-label="Timeline position"
		aria-valuemin={TIME_CONSTANTS.START_YEAR}
		aria-valuemax={TIME_CONSTANTS.END_YEAR}
		aria-valuenow={Math.round(centerYear)}
		aria-valuetext={formatDate(Math.round(centerYear), $currentLocale)}
		onpointerdown={handleThumbPointerDown}
	>
		{#if !compact}
			<!-- Positioned from the padding box: + 2px for the frame's bottom border -->
			<div
				class="pointer-events-none absolute left-1/2 w-0.5 -translate-x-1/2 bg-accent"
				style:top="calc(100% + 2px)"
				style:height="{handleStemPx}px"
			></div>
			<div
				class="pointer-events-none absolute left-1/2 flex -translate-x-1/2 items-center justify-center gap-0.5 rounded-full bg-accent"
				style:top="calc(100% + 2px + {handleStemPx}px)"
				style:width="{TIMELINE_NAVIGATOR_GRIP_WIDTH_PX}px"
				style:height="{TIMELINE_NAVIGATOR_GRIP_HEIGHT_PX}px"
			>
				<i class="h-1.5 w-px bg-surface"></i>
				<i class="h-1.5 w-px bg-surface"></i>
				<i class="h-1.5 w-px bg-surface"></i>
			</div>
		{/if}
	</div>

	<div class="pointer-events-none absolute inset-0 z-20 overflow-hidden">
		{#each navigatorMilestones as { milestone, centerX } (milestone.id)}
			<!-- The Big Bang sits on the left edge, cut in half: the track's origin -->
			<div
				class="absolute text-foreground"
				role="img"
				aria-label={milestone.label[$currentLocale]}
				title={milestone.label[$currentLocale]}
				style:left="{centerX}px"
				style:top="{milestoneCenterYPx}px"
				style:width="{milestoneSizePx}px"
				style:height="{milestoneSizePx}px"
				style:transform="translate(-50%, -50%)"
			>
				<NavigatorMilestoneIcon icon={milestone.icon} />
			</div>
		{/each}
	</div>
</div>
