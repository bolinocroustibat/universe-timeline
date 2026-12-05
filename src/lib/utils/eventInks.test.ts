import { describe, expect, test } from "bun:test"
import { EVENT_INK_COUNT, EVENT_INKS } from "#lib/constants/index.js"
import type { Event, EventInk } from "#lib/types/index.js"
import { assignEventInks } from "#lib/utils/eventInks.js"

const event = (id: number, date: number, ink?: EventInk): Event => ({
	id,
	parentPeriodId: null,
	date,
	dateUncertainty: null,
	ink,
	name: { en: "", fr: "" },
	description: { en: "", fr: "" },
	image: "",
})

describe("assignEventInks", () => {
	test("cycles inks and hatches in chronological order when none is named", () => {
		const styles = assignEventInks([
			event(1, 300),
			event(2, 100),
			event(3, 200),
		])
		expect(styles.get(2)).toEqual({ ink: 0, hatch: 0 })
		expect(styles.get(3)).toEqual({ ink: 1, hatch: 1 })
		expect(styles.get(1)).toEqual({ ink: 2, hatch: 2 })
	})

	test("uses the ink named in the data, keeping the hatch cycle", () => {
		const styles = assignEventInks([
			event(1, 100, "ochre"),
			event(2, 200, "ochre"),
		])
		const ochre = EVENT_INKS.indexOf("ochre")
		expect(styles.get(1)).toEqual({ ink: ochre, hatch: 0 })
		expect(styles.get(2)).toEqual({ ink: ochre, hatch: 1 })
	})

	test("wraps around the palette", () => {
		const events = Array.from({ length: EVENT_INK_COUNT + 1 }, (_, i) =>
			event(i, i),
		)
		expect(assignEventInks(events).get(EVENT_INK_COUNT)).toEqual({
			ink: 0,
			hatch: 0,
		})
	})
})
