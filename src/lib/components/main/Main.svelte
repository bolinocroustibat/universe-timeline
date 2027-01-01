<script lang="ts">
import { onMount } from "svelte"
import { cubicInOut, cubicOut } from "svelte/easing"
import { Tween } from "svelte/motion"
import { MediaQuery } from "svelte/reactivity"
import Zoom from "#lib/components/footer/Zoom.svelte"
import LeftArrow from "#lib/components/main/ArrowLeft.svelte"
import RightArrow from "#lib/components/main/ArrowRight.svelte"
import Content from "#lib/components/main/content/Content.svelte"
import DebugInfo from "#lib/components/main/DebugInfo.svelte"
import DockTools from "#lib/components/main/DockTools.svelte"
import TimelineNavigator from "#lib/components/main/TimelineNavigator.svelte"
import {
	DEFAULT_ZOOM_LEVEL,
	getZoomScale,
	MAX_ZOOM_LEVEL,
	PINCH_ZOOM_STEP_PX,
	TIME_CONSTANTS,
	TOUCH_PINCH_STEP_RATIO,
	WHEEL_ZOOM_STEP_PX,
} from "#lib/constants/index.js"
import { debugEnabled } from "#lib/stores/debugStore.js"
import { yearsPerPixel as yearsPerPixelStore } from "#lib/stores/viewportStore.js"
import { zoomLevel } from "#lib/stores/zoomStore.js"
import type { EventDateRange } from "#lib/utils/eventSpan.js"
import {
	getKeyboardZoomStep,
	shouldKeyboardZoom,
} from "#lib/utils/keyboardZoom.js"
import {
	cancelPointerClicks,
	forgetPointerClick,
	POINTER_DRAG_THRESHOLD_PX,
} from "#lib/utils/pointerClickOrDrag.js"
import {
	screenToTimelinePanDelta,
	screenToTimelineX,
	wheelDeltaToTimelinePanDelta,
	wheelDeltaToZoomDelta,
} from "#lib/utils/timelineCoordinates.js"
import { createFlight, getFlightDurationMs } from "#lib/utils/timelineFlight.js"
import {
	computeNavigatorThumb,
	getTimelineTotalSpan,
} from "#lib/utils/timelineNavigator.js"
import {
	formatTimelineUrl,
	getTimelineHistoryMode,
	parseTimelineUrl,
	type TimelineUrlCard,
	type TimelineUrlState,
} from "#lib/utils/timelineUrl.js"
import {
	canPanEarlier as canPanEarlierInViewport,
	canPanLater as canPanLaterInViewport,
	clampLeftEdgeOffset,
	getAnchoredLeftEdgeOffset,
	getCenteredLeftEdgeOffset,
	getFitZoomLevel,
	getMinLeftEdgeOffset,
	getNearestZoomLevel,
	interpolateYearSpan,
} from "#lib/utils/timelineViewport.js"
import { pinchLevelChange } from "#lib/utils/touchPinch.js"
import {
	createWheelZoomState,
	normalizeWheelDelta,
	stepWheelZoom,
	type WheelZoomState,
} from "#lib/utils/wheelZoom.js"
import { browser } from "$app/env"
import { pushState, replaceState } from "$app/navigation"
import { page } from "$app/state"

let containerElement: HTMLDivElement | undefined = $state()
let contentInstance:
	| {
			deselectCards: () => void
			showCard: (card: TimelineUrlCard) => void
	  }
	| undefined = $state()
let viewportWidth = $state(0)
let navigatorTrackWidth = $state(0)
// Gesture bookkeeping, read only by the handlers: plain variables, not state
// The pointer panning the timeline; other fingers are ignored until it is lifted, so a
// second one doesn't restart the drag from its own position
let dragPointerId: number | null = null
let startClientX = 0
let startClientY = 0
let pointerDownTarget: Element | null = null
let panStartLeftEdgeYearOffset = 0
// Fingers on the timeline (touch only), by pointer id: two of them make a pinch
const touchPoints = new Map<number, { x: number; y: number }>()
// The pinch under way: the fingers' spread and the zoom level when it began, and the
// year between the fingers, which stays between them as they zoom and move
let pinch: {
	startDistance: number
	startLevel: number
	anchorYear: number
} | null = null

// A shared link (?at=…&zoom=…&event=…) opens on its view. Read in the browser only: the
// zoom store is a module singleton, and setting it while rendering on the server would
// leak a request's zoom into the next ones.
const initialUrlState: TimelineUrlState = browser
	? parseTimelineUrl(page.url.searchParams)
	: {}
if (initialUrlState.zoomLevel !== undefined) {
	$zoomLevel = initialUrlState.zoomLevel
}

// Current position (left edge of viewport): the link's centre year, or the beginning of
// the timeline, a margin inside the screen
let leftEdgeYearOffset = $state(
	initialUrlState.centerYear !== undefined
		? getCenteredLeftEdgeOffset(
				initialUrlState.centerYear,
				getZoomScale($zoomLevel).viewportYearSpan,
			)
		: clampLeftEdgeOffset(0, getZoomScale($zoomLevel).viewportYearSpan),
)

// Open event or geological period, reported by Content, written to the URL
// (the link's until Content has loaded its data and applied it)
let selection = $state<TimelineUrlCard>({
	eventId: initialUrlState.eventId ?? null,
	periodId: initialUrlState.periodId ?? null,
})
// The card in the current history entry's URL: null until Content has opened the link's
let urlCard: TimelineUrlCard | null = null

function handleSelectionChange(next: TimelineUrlCard): void {
	urlCard ??= next
	selection = next
}

// Back and Forward: the view and the card of that history entry
function handlePopState(): void {
	const state = parseTimelineUrl(new URL(window.location.href).searchParams)
	finishZoomAnimation()
	$zoomLevel = state.zoomLevel ?? DEFAULT_ZOOM_LEVEL
	yearSpanTween.set(currentScale.viewportYearSpan, { duration: 0 })
	leftEdgeYearOffset =
		state.centerYear !== undefined
			? getCenteredLeftEdgeOffset(state.centerYear, viewportYearSpan)
			: clampLeftEdgeOffset(0, viewportYearSpan)
	urlCard = { eventId: state.eventId ?? null, periodId: state.periodId ?? null }
	contentInstance?.showCard(urlCard)
}

// A link that opens a card without a position (e.g. ?event=3): centre on its date. An
// event linked without a zoom is also fitted on screen, at once: there is no view yet
// to fly from
function centerOn(year: number, fit?: EventDateRange): void {
	if (initialUrlState.centerYear !== undefined) return
	finishZoomAnimation()
	if (fit && initialUrlState.zoomLevel === undefined) {
		$zoomLevel = getFitZoomLevel(fit)
		yearSpanTween.set(currentScale.viewportYearSpan, { duration: 0 })
	}
	leftEdgeYearOffset = getCenteredLeftEdgeOffset(year, viewportYearSpan)
}
// Wheel zoom pacing; not reactive, only read by the wheel handler
let wheelZoomState: WheelZoomState = createWheelZoomState()

function updateViewportWidth() {
	if (containerElement) {
		// Layout width along the timeline axis (stable under CSS rotation)
		viewportWidth = containerElement.clientWidth
	}
}

/** Moves the view's left edge, kept within the timeline */
function moveLeftEdgeTo(offset: number): void {
	leftEdgeYearOffset = clampLeftEdgeOffset(offset, viewportYearSpan)
}

function handleDragMove(e: PointerEvent) {
	if (e.pointerId !== dragPointerId || !containerElement) return
	e.preventDefault()

	const deltaX = screenToTimelinePanDelta(
		containerElement,
		startClientX,
		startClientY,
		e.clientX,
		e.clientY,
	)
	moveLeftEdgeTo(panStartLeftEdgeYearOffset - deltaX * yearsPerPixel)
}

function isCardTarget(target: Element | null): boolean {
	return (
		!!target?.closest("[data-event-card]") ||
		!!target?.closest("[data-event-talon]") ||
		!!target?.closest("[data-geological-period-card]") ||
		!!target?.closest("[data-geological-period-popover]")
	)
}

/** Ends the drag under way: releases its pointer and stops following it */
function endDrag(): void {
	if (dragPointerId === null || !containerElement) return
	if (containerElement.hasPointerCapture(dragPointerId)) {
		containerElement.releasePointerCapture(dragPointerId)
	}
	dragPointerId = null
	pointerDownTarget = null
	window.removeEventListener("pointermove", handleDragMove)
	window.removeEventListener("pointerup", stopDragging)
	window.removeEventListener("pointercancel", stopDragging)
	containerElement.style.cursor = "grab"
}

function stopDragging(e: PointerEvent) {
	if (e.pointerId !== dragPointerId) return

	const moved = Math.hypot(e.clientX - startClientX, e.clientY - startClientY)
	const tapTarget = pointerDownTarget
	endDrag()

	// A tap, not a gesture cancelled by the browser or the system
	if (
		e.type === "pointerup" &&
		moved <= POINTER_DRAG_THRESHOLD_PX &&
		!isCardTarget(tapTarget)
	) {
		contentInstance?.deselectCards()
	}
}

// Track scroll position and viewport width
$effect(() => {
	if (!containerElement) return

	const observer = new ResizeObserver(() => {
		updateViewportWidth()
	})
	observer.observe(containerElement)
	updateViewportWidth()

	return () => observer.disconnect()
})

onMount(() => {
	const handleOrientationChange = () => {
		updateViewportWidth()
	}

	window.addEventListener("orientationchange", handleOrientationChange)
	window.visualViewport?.addEventListener("resize", handleOrientationChange)

	// Escape closes the unfolded event (or selected period). Left/right arrows pan
	// like the on-screen arrows held down: from keydown until the key is released.
	// Up/down arrows, + and - zoom like the on-screen buttons, one hand on the arrows
	// steering the whole view.
	const handleKeydown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			cancelFlight()
			contentInstance?.deselectCards()
			return
		}
		const zoomStep = getKeyboardZoomStep(event.key)
		if (zoomStep !== null) {
			// Ctrl/Cmd + and - zoom the page, in the browser
			if (
				event.altKey ||
				event.metaKey ||
				event.ctrlKey ||
				isTextInput(event.target)
			) {
				return
			}
			event.preventDefault()
			const now = performance.now()
			if (!shouldKeyboardZoom(event.repeat, now, lastKeyboardZoomTime)) return
			const level = Math.min(MAX_ZOOM_LEVEL, Math.max(1, $zoomLevel + zoomStep))
			if (level === $zoomLevel) return
			lastKeyboardZoomTime = now
			performZoom(level)
			return
		}
		if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
		// Leave arrows to text fields and to browser shortcuts (Alt/Cmd + arrow: history)
		if (
			event.altKey ||
			event.metaKey ||
			event.ctrlKey ||
			isTextInput(event.target)
		) {
			return
		}
		event.preventDefault()
		// Held key: the pan interval already runs, ignore the key's auto-repeat
		if (event.repeat && keyboardPanKey === event.key) return
		keyboardPanKey = event.key
		startPan(event.key === "ArrowLeft" ? -1 : 1)
	}

	const handleKeyup = (event: KeyboardEvent) => {
		if (event.key === keyboardPanKey) stopKeyboardPan()
	}

	window.addEventListener("keydown", handleKeydown)
	window.addEventListener("keyup", handleKeyup)
	// A key released while the window is in the background never sends keyup
	window.addEventListener("blur", stopKeyboardPan)
	window.addEventListener("popstate", handlePopState)

	return () => {
		window.removeEventListener("pointermove", handleDragMove)
		window.removeEventListener("pointerup", stopDragging)
		window.removeEventListener("pointercancel", stopDragging)
		window.removeEventListener("pointermove", handleTouchMove)
		window.removeEventListener("pointerup", handleTouchEnd)
		window.removeEventListener("pointercancel", handleTouchEnd)
		window.removeEventListener("orientationchange", handleOrientationChange)
		window.visualViewport?.removeEventListener(
			"resize",
			handleOrientationChange,
		)
		window.removeEventListener("keydown", handleKeydown)
		window.removeEventListener("keyup", handleKeyup)
		window.removeEventListener("blur", stopKeyboardPan)
		window.removeEventListener("popstate", handlePopState)
		stopPanning()
		stopFlight()
	}
})

// Calculate base measurements based on viewport
let currentScale = $derived(getZoomScale($zoomLevel))

// The span on screen glides from one zoom level's to the next (on a log scale, so each
// frame scales the view by the same factor) instead of jumping; the year under the
// pointer, or between the fingers, stays in place meanwhile (zoomAnchor)
const ZOOM_ANIMATION_MS = 180
const reducedMotion = new MediaQuery("(prefers-reduced-motion: reduce)", false)
const yearSpanTween = new Tween(getZoomScale($zoomLevel).viewportYearSpan, {
	duration: ZOOM_ANIMATION_MS,
	easing: cubicOut,
	interpolate: (from: number, to: number) => (t: number) =>
		interpolateYearSpan(from, to, t),
})
let zoomAnchor = $state<{ year: number; screenFraction: number } | null>(null)
let viewportYearSpan = $derived(yearSpanTween.current)
// The axis takes the graduations of the level nearest to the span on screen
let gridZoomLevel = $derived(getNearestZoomLevel(viewportYearSpan))

$effect(() => {
	const span = yearSpanTween.current
	if (!zoomAnchor) return
	leftEdgeYearOffset = getAnchoredLeftEdgeOffset(
		zoomAnchor.year,
		zoomAnchor.screenFraction,
		span,
	)
})

/**
 * Ends a zoom animation at once, at its target, and lets the view move freely: before
 * anything else moves it (a drag, the arrows, the navigator…).
 */
function finishZoomAnimation(): void {
	cancelFlight()
	zoomAnchor = null
	yearSpanTween.set(currentScale.viewportYearSpan, { duration: 0 })
}

// The flight to an event under way (its animation frame), if any
let flightFrame: number | null = null

/** Stops the flight under way where it is; true if there was one */
function stopFlight(): boolean {
	if (flightFrame === null) return false
	cancelAnimationFrame(flightFrame)
	flightFrame = null
	return true
}

/**
 * Cancels the flight under way, without landing: the view settles on the zoom level
 * nearest to where it is, around the same centre year.
 */
function cancelFlight(): void {
	if (!stopFlight()) return
	const year = centerYear
	yearSpanTween.set(currentScale.viewportYearSpan, { duration: 0 })
	leftEdgeYearOffset = getCenteredLeftEdgeOffset(year, viewportYearSpan)
}

/**
 * Flies to an event: zooms out, pans and zooms back in (timelineFlight.ts), landing on
 * the deepest level that fits its dates, centred on it, then calls `onLanded`. Any
 * gesture cancels the flight on the way, and `onLanded` is not called.
 */
function flyToEvent(range: EventDateRange, onLanded: () => void): void {
	stopFlight()
	zoomAnchor = null
	const level = getFitZoomLevel(range)
	const toSpan = getZoomScale(level).viewportYearSpan
	const toLeftEdgeOffset = getCenteredLeftEdgeOffset(range.center, toSpan)

	const land = (): void => {
		flightFrame = null
		$zoomLevel = level
		yearSpanTween.set(toSpan, { duration: 0 })
		leftEdgeYearOffset = toLeftEdgeOffset
		onLanded()
	}
	if (reducedMotion.current || viewportWidth <= 0) {
		land()
		return
	}

	const flight = createFlight(
		{ center: centerYear, span: viewportYearSpan },
		{
			center: TIME_CONSTANTS.START_YEAR + toLeftEdgeOffset + toSpan / 2,
			span: toSpan,
		},
	)
	const duration = getFlightDurationMs(flight.length)
	const startTime = performance.now()
	const step = (now: number): void => {
		const t = (now - startTime) / duration
		if (t >= 1) {
			land()
			return
		}
		const view = flight.at(cubicInOut(Math.max(0, t)))
		// The zoom indicator follows the flight
		$zoomLevel = getNearestZoomLevel(view.span)
		yearSpanTween.set(view.span, { duration: 0 })
		leftEdgeYearOffset = getCenteredLeftEdgeOffset(view.center, view.span)
		flightFrame = requestAnimationFrame(step)
	}
	flightFrame = requestAnimationFrame(step)
}
let yearsPerPixel: number = $derived(
	viewportWidth > 0 ? viewportYearSpan / viewportWidth : 0,
)

// Share the current scale with the footer (scale label)
$effect(() => {
	yearsPerPixelStore.set(yearsPerPixel)
})

// Calculate the year at the center of the viewport
let centerYear = $derived(
	TIME_CONSTANTS.START_YEAR +
		leftEdgeYearOffset +
		(viewportWidth * yearsPerPixel) / 2,
)

// Keep the URL in step with the view, so it can be shared and survives a reload:
// written once the view has settled (not on every frame while panning), in a new
// history entry when the open card changed, replacing the current one otherwise
const URL_UPDATE_DELAY_MS = 300
$effect(() => {
	if (!browser || viewportWidth <= 0 || yearsPerPixel <= 0) return
	const query = formatTimelineUrl({
		centerYear,
		zoomLevel: $zoomLevel,
		yearsPerPixel,
		isDefaultPosition:
			Math.abs(leftEdgeYearOffset - getMinLeftEdgeOffset(viewportYearSpan)) <
			yearsPerPixel,
		eventId: selection.eventId,
		periodId: selection.periodId,
		debug: $debugEnabled,
	})
	const timer = setTimeout(() => {
		// The address bar, not page.url: a shallow replaceState doesn't update page.url
		const url = new URL(window.location.href)
		if (url.search.replace(/^\?/, "") === query) return
		url.search = query
		const mode = getTimelineHistoryMode(urlCard, selection)
		if (mode === "push") pushState(url, page.state)
		else replaceState(url, page.state)
		if (urlCard) urlCard = { ...selection }
	}, URL_UPDATE_DELAY_MS)
	return () => clearTimeout(timer)
})

// Calculate years per major tick based on zoom level (for debug info)
let majorTickInterval: number = $derived(
	getZoomScale(gridZoomLevel).majorTickInterval,
)
let minorTickInterval: number = $derived(
	getZoomScale(gridZoomLevel).minorTickInterval,
)

// Calculate viewport boundaries
let leftEdgeYear = $derived(TIME_CONSTANTS.START_YEAR + leftEdgeYearOffset)
let rightEdgeYear = $derived(
	TIME_CONSTANTS.START_YEAR +
		leftEdgeYearOffset +
		viewportWidth * yearsPerPixel,
)

let navigatorTotalSpan = $derived(getTimelineTotalSpan())
let navigatorThumbGeometry = $derived(
	computeNavigatorThumb(leftEdgeYear, rightEdgeYear, navigatorTrackWidth),
)
let centerTimelinePercent = $derived(
	navigatorTotalSpan > 0
		? ((centerYear - TIME_CONSTANTS.START_YEAR) / navigatorTotalSpan) * 100
		: 0,
)
let canPanEarlier = $derived(
	canPanEarlierInViewport(leftEdgeYearOffset, viewportYearSpan),
)
let canPanLater = $derived(
	canPanLaterInViewport(leftEdgeYearOffset, viewportYearSpan),
)

function handlePointerDown(e: PointerEvent) {
	if (!containerElement || e.button !== 0) return
	// A finger or a click takes the view over from a zoom still gliding
	if (!pinch) finishZoomAnimation()
	if (e.pointerType === "touch") {
		trackTouch(e)
		// A second finger: the drag of the first becomes a pinch
		if (touchPoints.size === 2) {
			startPinch()
			return
		}
		if (pinch) return
		// A finger on an unfolded card's description scrolls it, natively
		if ((e.target as Element).closest("[data-scrollable]")) return
	}
	// A drag is under way: ignore this finger (unless the drag's pointer was lost)
	if (
		dragPointerId !== null &&
		containerElement.hasPointerCapture(dragPointerId)
	) {
		return
	}
	// Nor on a link (a card's sources): capturing the pointer would retarget its click
	// to the container, and the link would not open
	if ((e.target as Element).closest("[data-pan-arrow], a[href]")) return

	pointerDownTarget = e.target as Element
	dragPointerId = e.pointerId
	startClientX = e.clientX
	startClientY = e.clientY
	panStartLeftEdgeYearOffset = leftEdgeYearOffset
	containerElement.setPointerCapture(e.pointerId)
	containerElement.style.cursor = "grabbing"

	window.addEventListener("pointermove", handleDragMove, { passive: false })
	window.addEventListener("pointerup", stopDragging)
	window.addEventListener("pointercancel", stopDragging)
}

/** Starts following a finger on the timeline, for a possible pinch */
function trackTouch(e: PointerEvent): void {
	if (touchPoints.size === 0) {
		window.addEventListener("pointermove", handleTouchMove, { passive: false })
		window.addEventListener("pointerup", handleTouchEnd)
		window.addEventListener("pointercancel", handleTouchEnd)
	}
	touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY })
}

/** The two fingers' spread (screen px) and the timeline X midway between them */
function getPinchGeometry(): { distance: number; midX: number } | null {
	if (!containerElement || touchPoints.size !== 2) return null
	const [a, b] = [...touchPoints.values()]
	return {
		distance: Math.hypot(b.x - a.x, b.y - a.y),
		midX: screenToTimelineX(containerElement, (a.x + b.x) / 2, (a.y + b.y) / 2),
	}
}

function startPinch(): void {
	const geometry = getPinchGeometry()
	if (!geometry || !containerElement) return
	// End the first finger's drag, without the tap it would read on release
	endDrag()
	// Neither finger clicks the card it may rest on when lifted
	cancelPointerClicks(touchPoints.keys())
	pinch = {
		startDistance: geometry.distance,
		startLevel: $zoomLevel,
		anchorYear:
			TIME_CONSTANTS.START_YEAR +
			leftEdgeYearOffset +
			geometry.midX * yearsPerPixel,
	}
}

function handleTouchMove(e: PointerEvent): void {
	if (!touchPoints.has(e.pointerId)) return
	touchPoints.set(e.pointerId, { x: e.clientX, y: e.clientY })
	if (!pinch || viewportWidth <= 0) return
	e.preventDefault()
	const geometry = getPinchGeometry()
	if (!geometry) return
	const level = Math.max(
		1,
		Math.min(
			MAX_ZOOM_LEVEL,
			pinch.startLevel +
				pinchLevelChange(
					pinch.startDistance,
					geometry.distance,
					TOUCH_PINCH_STEP_RATIO,
				),
		),
	)
	const screenFraction = geometry.midX / viewportWidth
	if (level !== $zoomLevel) {
		performZoom(level, pinch.anchorYear, screenFraction)
	} else {
		// Same level: the fingers moving together pan the timeline, through the anchor
		// that also keeps them on their year while a zoom glides
		zoomAnchor = { year: pinch.anchorYear, screenFraction }
	}
}

function handleTouchEnd(e: PointerEvent): void {
	if (!touchPoints.delete(e.pointerId)) return
	forgetPointerClick(e.pointerId)
	// One of three fingers lifted: the two left start a pinch of their own (a third
	// finger freezes the pinch, as its fingers are no longer a pair). One of two lifted
	// ends the pinch; the other doesn't pan until put down again
	if (touchPoints.size === 2) startPinch()
	else if (touchPoints.size < 2) pinch = null
	if (touchPoints.size === 0) {
		window.removeEventListener("pointermove", handleTouchMove)
		window.removeEventListener("pointerup", handleTouchEnd)
		window.removeEventListener("pointercancel", handleTouchEnd)
	}
}

/** Can this element still scroll vertically in the wheel's direction? */
function canScrollVertically(element: HTMLElement, deltaY: number): boolean {
	if (deltaY > 0) {
		return element.scrollTop + element.clientHeight < element.scrollHeight - 1
	}
	if (deltaY < 0) {
		return element.scrollTop > 0
	}
	return false
}

// WheelEvent: mouse wheel, trackpad swipe, and pinch
function handleWheel(e: WheelEvent) {
	// Let an unfolded card's long description scroll instead of zooming the timeline
	const scrollable = (e.target as Element | null)?.closest<HTMLElement>(
		"[data-scrollable]",
	)
	if (scrollable && canScrollVertically(scrollable, e.deltaY)) return

	e.preventDefault()
	if (!containerElement) return
	// A touch pinch under way zooms through the fingers; some systems also report it as
	// ctrl + wheel events, which would zoom a second time
	if (pinch) return

	// Map pointer position to layout coordinates (handles CSS rotation)
	const pointerLocalX = screenToTimelineX(
		containerElement,
		e.clientX,
		e.clientY,
	)

	// Calculate the year at the pointer position
	const leftEdgeYear = TIME_CONSTANTS.START_YEAR + leftEdgeYearOffset
	const mouseCursorYear = leftEdgeYear + pointerLocalX * yearsPerPixel

	// Pinch reported on the Z axis (positive deltaZ = pinch out = zoom in).
	// Handled alone, so a gesture that also sets deltaY doesn't zoom twice.
	if (e.deltaZ !== 0) {
		applyWheelZoom(
			-normalizeWheelDelta(e.deltaZ, e.deltaMode),
			e.timeStamp,
			PINCH_ZOOM_STEP_PX,
			mouseCursorYear,
			pointerLocalX,
		)
		return
	}

	// In pixels: Firefox reports a mouse wheel in lines (deltaMode 1)
	const deltaX = normalizeWheelDelta(e.deltaX, e.deltaMode)
	const deltaY = normalizeWheelDelta(e.deltaY, e.deltaMode)
	const panLayoutDelta = wheelDeltaToTimelinePanDelta(
		containerElement,
		deltaX,
		deltaY,
	)
	const zoomScreenDelta = wheelDeltaToZoomDelta(deltaX, deltaY)

	if (Math.abs(panLayoutDelta) > Math.abs(zoomScreenDelta)) {
		finishZoomAnimation()
		moveLeftEdgeTo(leftEdgeYearOffset + panLayoutDelta * yearsPerPixel)
	} else if (zoomScreenDelta !== 0) {
		// Browsers report a trackpad pinch as a wheel event with ctrlKey set
		applyWheelZoom(
			zoomScreenDelta,
			e.timeStamp,
			e.ctrlKey ? PINCH_ZOOM_STEP_PX : WHEEL_ZOOM_STEP_PX,
			mouseCursorYear,
			pointerLocalX,
		)
	}
}

/** Paces wheel/trackpad zoom (positive delta zooms out) so one gesture doesn't run through every level. */
function applyWheelZoom(
	deltaPx: number,
	time: number,
	stepPx: number,
	anchorYear: number,
	anchorX: number,
): void {
	const result = stepWheelZoom(wheelZoomState, deltaPx, time, stepPx)
	wheelZoomState = result.state
	if (result.levelChange === 0) return

	const newZoomLevel = Math.max(
		1,
		Math.min(MAX_ZOOM_LEVEL, $zoomLevel + result.levelChange),
	)
	if (newZoomLevel !== $zoomLevel) {
		// The year under the pointer stays under it
		performZoom(newZoomLevel, anchorYear, anchorX / viewportWidth)
	}
}

function navigateToCenterYear(targetCenterYear: number) {
	finishZoomAnimation()
	leftEdgeYearOffset = getCenteredLeftEdgeOffset(
		targetCenterYear,
		viewportYearSpan,
	)
}

function navigateToLeftEdgeYear(targetLeftEdgeYear: number) {
	finishZoomAnimation()
	moveLeftEdgeTo(targetLeftEdgeYear - TIME_CONSTANTS.START_YEAR)
}

/**
 * Zooms keeping `anchorYear` (by default the centre's) at `screenFraction` of the
 * screen's width (by default its centre), the span gliding to the new level's.
 */
function performZoom(
	newZoomLevel: number,
	anchorYear: number = centerYear,
	screenFraction: number = 0.5,
) {
	cancelFlight()
	$zoomLevel = newZoomLevel
	const newViewportYearSpan = getZoomScale(newZoomLevel).viewportYearSpan

	// Viewport not laid out yet: no animation, keep the position clamped to the new span
	if (viewportWidth <= 0) {
		zoomAnchor = null
		yearSpanTween.set(newViewportYearSpan, { duration: 0 })
		leftEdgeYearOffset = clampLeftEdgeOffset(
			leftEdgeYearOffset,
			newViewportYearSpan,
		)
		return
	}

	// The span glides to the new level's; the anchor effect keeps the year in place
	zoomAnchor = { year: anchorYear, screenFraction }
	yearSpanTween.set(newViewportYearSpan, {
		duration: reducedMotion.current ? 0 : ZOOM_ANIMATION_MS,
	})
}

// Arrow panning functions
let panInterval: ReturnType<typeof setInterval> | undefined

type PanDirection = -1 | 1

function canPan(direction: PanDirection): boolean {
	return direction < 0 ? canPanEarlier : canPanLater
}

/** One step of a held arrow: 1% of the viewport width, earlier (-1) or later (1) */
function panStep(direction: PanDirection): void {
	finishZoomAnimation()
	moveLeftEdgeTo(
		leftEdgeYearOffset + direction * viewportWidth * 0.01 * yearsPerPixel,
	)
	if (!canPan(direction)) stopPanning()
}

function startPan(direction: PanDirection): void {
	if (!canPan(direction)) return
	stopPanning()
	panStep(direction)
	panInterval = setInterval(() => panStep(direction), 16) // ~60fps
	window.addEventListener("pointerup", stopPanning)
	window.addEventListener("pointercancel", stopPanning)
}

// Arrow key currently panning the timeline (keyboard hold-pan), if any
let keyboardPanKey: string | null = null
// When a zoom key last changed the level, to pace a held key's auto-repeat
let lastKeyboardZoomTime = Number.NEGATIVE_INFINITY

function stopKeyboardPan() {
	if (keyboardPanKey === null) return
	keyboardPanKey = null
	stopPanning()
}

function isTextInput(target: EventTarget | null): boolean {
	if (!(target instanceof HTMLElement)) return false
	return (
		target.isContentEditable ||
		target instanceof HTMLInputElement ||
		target instanceof HTMLTextAreaElement ||
		target instanceof HTMLSelectElement
	)
}

function stopPanning() {
	if (panInterval) {
		clearInterval(panInterval)
		panInterval = undefined
	}
	window.removeEventListener("pointerup", stopPanning)
	window.removeEventListener("pointercancel", stopPanning)
}

function handleNavigatorTrackWidthChange(width: number) {
	navigatorTrackWidth = width
}
</script>

<main class="flex-1 w-full overflow-hidden flex flex-col">
	{#if $debugEnabled}
		<DebugInfo
			zoomLevel={$zoomLevel}
			{viewportYearSpan}
			{yearsPerPixel}
			majorTickInterval={majorTickInterval}
			minorTickInterval={minorTickInterval}
			{viewportWidth}
			{leftEdgeYear}
			{rightEdgeYear}
			{centerYear}
			isPastPresent={rightEdgeYear > TIME_CONSTANTS.END_YEAR}
			isBeforeStart={leftEdgeYear < TIME_CONSTANTS.START_YEAR}
			thumbCenterX={navigatorThumbGeometry.centerX}
			thumbLeftX={navigatorThumbGeometry.leftX}
			thumbWidth={navigatorThumbGeometry.width}
			centerTimelinePercent={centerTimelinePercent}
		/>
	{/if}

	<!-- Neatline: the frame's outer line and sides (its graduated top and bottom bands
	     are drawn by TimelineGrid); see .neatline in app.css -->
	<div class="neatline flex-1 flex flex-col min-h-0 mb-[var(--dock-gap)]">
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			bind:this={containerElement}
			onpointerdown={handlePointerDown}
			onpointerup={stopDragging}
			onpointercancel={stopDragging}
			onwheel={handleWheel}
			class="pan-container flex-1 w-full flex flex-col overflow-hidden cursor-grab select-none relative"
		>
			<Content
				bind:this={contentInstance}
				zoomLevel={gridZoomLevel}
				{viewportWidth}
				{viewportYearSpan}
				{yearsPerPixel}
				{leftEdgeYear}
				{rightEdgeYear}
				initialSelection={{
					eventId: initialUrlState.eventId,
					periodId: initialUrlState.periodId,
				}}
				onSelectionChange={handleSelectionChange}
				onCenterOn={centerOn}
				onFlyToEvent={flyToEvent}
			/>

			<!-- Navigation arrows -->
			<LeftArrow disabled={!canPanEarlier} onPointerDown={() => startPan(-1)} />
			<RightArrow disabled={!canPanLater} onPointerDown={() => startPan(1)} />
		</div>
	</div>

	<!-- Navigation dock: the two navigation instruments, the navigator and the zoom, side
	     by side in framed panels, on every screen: never stacked, which would take height
	     from the timeline (a phone held upright is turned sideways by CSS, but media
	     queries still see its narrow portrait width). Centred between
	     the neatline and the page bottom: --dock-gap above (app.css), as
	     high as the credits line below (Footer.svelte) -->
	<div
		class="flex flex-shrink-0 flex-row items-stretch gap-3 px-[var(--dock-inline)] large:gap-4"
	>
		<div class="min-w-0 flex-1 border border-foreground">
			<TimelineNavigator
				{leftEdgeYear}
				{rightEdgeYear}
				{centerYear}
				onNavigateToLeftEdgeYear={navigateToLeftEdgeYear}
				onNavigateToCenterYear={navigateToCenterYear}
				onTrackWidthChange={handleNavigatorTrackWidthChange}
			/>
		</div>
		<div
			class="flex items-center justify-center border border-foreground bg-surface px-2 large:px-4 large:py-2"
		>
			<Zoom onZoomRequest={(level) => performZoom(level)} />
		</div>
		<!-- Small screens: the header's buttons, as there is no header -->
		<div class="flex items-center border border-foreground bg-surface px-2 large:hidden">
			<DockTools />
		</div>
	</div>
</main>
