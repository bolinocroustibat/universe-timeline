import type { Attachment } from "svelte/attachments"

export const POINTER_DRAG_THRESHOLD_PX = 5

/** Pointers that took part in another gesture (a pinch): lifting them is no click */
const cancelledPointers = new Set<number>()

/**
 * Lifting these pointers won't click whatever they were pressed on: a finger held still
 * on a card while another one pinches is not a tap on that card. Main.svelte calls it
 * when a pinch begins, and forgetPointerClick once each finger is lifted.
 */
export function cancelPointerClicks(pointerIds: Iterable<number>): void {
	for (const id of pointerIds) cancelledPointers.add(id)
}

/** After the pointer's release has been handled everywhere: it may click again */
export function forgetPointerClick(pointerId: number): void {
	queueMicrotask(() => cancelledPointers.delete(pointerId))
}

export function bindPointerClick(
	onClick: () => void,
): Attachment<HTMLElement | SVGElement> {
	return (node) => attachPointerClick(node, onClick)
}

function attachPointerClick(
	node: HTMLElement | SVGElement,
	onClick: () => void,
): () => void {
	let startX = 0
	let startY = 0
	let pointerId = -1
	let dragged = false

	function cleanup() {
		window.removeEventListener("pointermove", handlePointerMove)
		window.removeEventListener("pointerup", handlePointerUp)
		window.removeEventListener("pointercancel", handlePointerUp)
	}

	function handlePointerMove(e: PointerEvent) {
		if (e.pointerId !== pointerId) return

		const distance = Math.hypot(e.clientX - startX, e.clientY - startY)
		if (distance > POINTER_DRAG_THRESHOLD_PX) {
			dragged = true
		}
	}

	function handlePointerUp(e: PointerEvent) {
		if (e.pointerId !== pointerId) return

		cleanup()

		// Cancelled by the browser (it took the gesture over to scroll), or part of a
		// pinch: no click
		if (e.type === "pointercancel" || cancelledPointers.has(e.pointerId)) return

		if (!dragged) {
			onClick()
		}
	}

	function handlePointerDown(e: Event) {
		if (!(e instanceof PointerEvent) || e.button !== 0) return

		startX = e.clientX
		startY = e.clientY
		pointerId = e.pointerId
		dragged = false

		window.addEventListener("pointermove", handlePointerMove)
		window.addEventListener("pointerup", handlePointerUp)
		window.addEventListener("pointercancel", handlePointerUp)
	}

	const pointerDownListener = handlePointerDown as EventListener

	node.addEventListener("pointerdown", pointerDownListener)

	return () => {
		cleanup()
		node.removeEventListener("pointerdown", pointerDownListener)
	}
}

/**
 * A click that closes an open card or period from anywhere inside it, like a click
 * outside does. Goes through bindPointerClick (so a drag still pans the timeline), and
 * leaves alone a click on the scrollbar of a `[data-scrollable]` description, on a
 * link (a source), which opens in a new tab and leaves the card open, or on the card's
 * image (`[data-card-image]`), which shows it whole.
 */
export function bindDismissClick(
	onDismiss: () => void,
): Attachment<HTMLElement> {
	return (node) => attachDismissClick(node, onDismiss)
}

function attachDismissClick(
	node: HTMLElement,
	onDismiss: () => void,
): () => void {
	let ignored = false

	function handlePointerDown(e: PointerEvent) {
		const target = e.target instanceof Element ? e.target : null
		const scroller = target?.closest("[data-scrollable]")
		const onScrollbar =
			scroller instanceof HTMLElement &&
			e.clientX > scroller.getBoundingClientRect().left + scroller.clientWidth
		ignored = onScrollbar || target?.closest("a, [data-card-image]") != null
	}

	node.addEventListener("pointerdown", handlePointerDown, true)
	const detachClick = attachPointerClick(node, () => {
		if (!ignored) onDismiss()
	})

	return () => {
		detachClick()
		node.removeEventListener("pointerdown", handlePointerDown, true)
	}
}
