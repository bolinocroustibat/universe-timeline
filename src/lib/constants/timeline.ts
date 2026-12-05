export const TIME_CONSTANTS = {
	/**
	 * The Big Bang, 13.787 ± 0.020 billion years ago (Planck 2018), minus its
	 * uncertainty, so the whole Big Bang margin fits on the timeline.
	 */
	START_YEAR: -13_807_000_000,
	END_YEAR: new Date().getFullYear(),
} as const
