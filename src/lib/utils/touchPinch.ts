/**
 * Zoom levels for a two-finger pinch on a touch screen: the fingers' spread, compared
 * with their spread when the pinch began, in whole steps of `stepRatio` (spreading the
 * fingers zooms in). Counted from the start of the pinch, not event by event, so a
 * pinch held still never drifts and going back undoes the levels.
 *
 * @param startDistance - Distance between the two fingers when the pinch began (px)
 * @param distance - Current distance between them (px)
 * @param stepRatio - Spread factor per zoom level (> 1)
 * @returns Levels to add to the level the pinch began at: positive zooms in
 */
export function pinchLevelChange(
	startDistance: number,
	distance: number,
	stepRatio: number,
): number {
	if (startDistance <= 0 || distance <= 0 || stepRatio <= 1) return 0
	const steps = Math.trunc(
		Math.log(distance / startDistance) / Math.log(stepRatio),
	)
	// No -0: a pinch back to its start is no change
	return steps === 0 ? 0 : steps
}
