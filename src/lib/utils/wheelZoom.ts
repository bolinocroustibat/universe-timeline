import {
	WHEEL_GESTURE_IDLE_MS,
	WHEEL_ZOOM_COOLDOWN_MS,
} from "#lib/constants/index.js"

/** Pixels per line and per page, for wheel events not reported in pixels. */
const LINE_HEIGHT_PX = 16
const PAGE_HEIGHT_PX = 800

/** Running state of the wheel zoom gesture; keep one per timeline. */
export interface WheelZoomState {
	/** Zoom-axis delta gathered since the last level change (px, signed). */
	accumulated: number
	/** Timestamp of the previous wheel event (ms). */
	lastEventTime: number
	/** Timestamp of the previous level change (ms). */
	lastStepTime: number
}

export interface WheelZoomResult {
	state: WheelZoomState
	/** Zoom levels to add: +1 zooms in, -1 zooms out, 0 waits for more delta. */
	levelChange: -1 | 0 | 1
}

export function createWheelZoomState(): WheelZoomState {
	return {
		accumulated: 0,
		lastEventTime: Number.NEGATIVE_INFINITY,
		lastStepTime: Number.NEGATIVE_INFINITY,
	}
}

/**
 * Converts a wheel delta to pixels, whatever its `deltaMode`
 * (0 = pixels, 1 = lines, 2 = pages).
 */
export function normalizeWheelDelta(delta: number, deltaMode: number): number {
	if (deltaMode === 1) return delta * LINE_HEIGHT_PX
	if (deltaMode === 2) return delta * PAGE_HEIGHT_PX
	return delta
}

/**
 * Paces zoom levels for one wheel event.
 *
 * A trackpad sends dozens of small events per gesture (plus momentum), a mouse one
 * event per notch. So the first event of a gesture zooms one level at once, and the
 * following ones accumulate until `stepPx`, at most one level per event and per
 * `WHEEL_ZOOM_COOLDOWN_MS`. Reversing direction starts the count again.
 *
 * @param state - State returned by the previous call
 * @param deltaPx - Zoom-axis delta in pixels; positive zooms out (like `deltaY`)
 * @param time - Event timestamp (ms)
 * @param stepPx - Delta needed for each extra level within a gesture
 */
export function stepWheelZoom(
	state: WheelZoomState,
	deltaPx: number,
	time: number,
	stepPx: number,
): WheelZoomResult {
	if (deltaPx === 0 || !Number.isFinite(deltaPx)) {
		return { state, levelChange: 0 }
	}

	const levelChange = deltaPx > 0 ? -1 : 1
	const isNewGesture = time - state.lastEventTime > WHEEL_GESTURE_IDLE_MS
	const reversed = Math.sign(state.accumulated) === -Math.sign(deltaPx)
	const accumulated =
		isNewGesture || reversed ? deltaPx : state.accumulated + deltaPx

	const canStep =
		isNewGesture ||
		(Math.abs(accumulated) >= stepPx &&
			time - state.lastStepTime >= WHEEL_ZOOM_COOLDOWN_MS)

	if (canStep) {
		return {
			state: { accumulated: 0, lastEventTime: time, lastStepTime: time },
			levelChange,
		}
	}

	return {
		state: { ...state, accumulated, lastEventTime: time },
		levelChange: 0,
	}
}
