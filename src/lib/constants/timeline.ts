export const TIME_CONSTANTS = {
	/**
	 * The Big Bang, 13.787 billion years ago (Planck 2018): the timeline's origin. The
	 * age of the universe is known to ± 20 million years, but the early universe's
	 * events are dated from the Big Bang (see PointEvent.ageUncertainty).
	 */
	START_YEAR: -13_787_000_000,
	END_YEAR: new Date().getFullYear(),
} as const
