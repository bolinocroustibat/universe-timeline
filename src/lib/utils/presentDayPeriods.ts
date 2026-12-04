import type { GeologicalPeriod } from "#lib/types/index.js"

/**
 * Stretches geological periods that end at the present day up to `presentYear`.
 *
 * Source data stores the present-day end as a fixed year (e.g. 2015), while the
 * timeline ends at the current year. Without this, the last years of the timeline
 * show no period. Only periods ending in the Common Era (end > 0) and before
 * `presentYear` are touched: no geological period boundary falls in that range
 * other than "today".
 */
export function extendPresentDayPeriods<
	T extends Pick<GeologicalPeriod, "end" | "duration">,
>(periods: T[], presentYear: number): T[] {
	return periods.map((period) => {
		if (period.end <= 0 || period.end >= presentYear) {
			return period
		}

		return {
			...period,
			end: presentYear,
			duration: period.duration + (presentYear - period.end),
		}
	})
}
