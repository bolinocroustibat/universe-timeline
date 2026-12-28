import {
	FLIGHT_MAX_MS,
	FLIGHT_MIN_MS,
	FLIGHT_MS_PER_PATH_UNIT,
	FLIGHT_RHO,
} from "#lib/constants/index.js"

/** A view of the timeline: the year at the centre of the screen and the years it spans. */
export type FlightView = { center: number; span: number }

export type Flight = {
	/** Length of the path, in van Wijk and Nuij's units: a zoom by e^ρ is one unit */
	length: number
	/** The view `s` of the way along the path, from 0 (the start) to 1 (the end) */
	at: (s: number) => FlightView
}

/** Below this share of the wider span, two centres count as the same: a pure zoom. */
const SAME_CENTER_RATIO = 1e-9

/**
 * The flight from one view to another along the path of van Wijk and Nuij, "Smooth and
 * efficient zooming and panning" (2003), as in Google Earth: it zooms out just enough to
 * see both ends, pans, and zooms back in. `rho` weighs zooming against panning: the
 * higher, the further out it zooms.
 */
export function createFlight(
	from: FlightView,
	to: FlightView,
	rho: number = FLIGHT_RHO,
): Flight {
	const { center: u0, span: w0 } = from
	const { center: u1, span: w1 } = to
	const dx = u1 - u0
	const distance = Math.abs(dx)
	const end = (s: number, view: () => FlightView): FlightView =>
		s <= 0 ? from : s >= 1 ? to : view()

	if (distance <= Math.max(w0, w1) * SAME_CENTER_RATIO) {
		const length = Math.abs(Math.log(w1 / w0)) / rho
		return {
			length,
			at: (s) =>
				end(s, () => ({
					center: u0 + s * dx,
					span: w0 * (w1 / w0) ** s,
				})),
		}
	}

	const rho2 = rho * rho
	const rho4 = rho2 * rho2
	const b0 =
		(w1 * w1 - w0 * w0 + rho4 * distance * distance) /
		(2 * w0 * rho2 * distance)
	const b1 =
		(w1 * w1 - w0 * w0 - rho4 * distance * distance) /
		(2 * w1 * rho2 * distance)
	// ln(√(b² + 1) − b), written as −asinh(b): the plain form loses every digit when b is
	// large, as for a flight from the whole timeline down to a few centuries
	const r0 = -Math.asinh(b0)
	const r1 = -Math.asinh(b1)
	const length = (r1 - r0) / rho
	const coshR0 = Math.cosh(r0)
	const sinhR0 = Math.sinh(r0)

	return {
		length,
		at: (s) =>
			end(s, () => {
				const r = rho * s * length + r0
				const travelled =
					(w0 / (rho2 * distance)) * (coshR0 * Math.tanh(r) - sinhR0)
				return {
					center: u0 + travelled * dx,
					span: (w0 * coshR0) / Math.cosh(r),
				}
			}),
	}
}

/** How long a flight takes: in step with its path's length, within bounds (ms). */
export function getFlightDurationMs(length: number): number {
	return Math.min(
		FLIGHT_MAX_MS,
		Math.max(FLIGHT_MIN_MS, length * FLIGHT_MS_PER_PATH_UNIT),
	)
}
