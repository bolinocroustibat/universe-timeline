import { describe, expect, test } from "bun:test"
import {
	DEFAULT_ZOOM_LEVEL,
	MAX_ZOOM_LEVEL,
	TIME_CONSTANTS,
} from "#lib/constants/index.js"
import {
	formatTimelineUrl,
	getTimelineHistoryMode,
	parseTimelineUrl,
} from "#lib/utils/timelineUrl.js"

const parse = (query: string) => parseTimelineUrl(new URLSearchParams(query))

describe("parseTimelineUrl", () => {
	test("reads a full view", () => {
		expect(parse("at=-4540000000&zoom=8&event=3")).toEqual({
			centerYear: -4_540_000_000,
			zoomLevel: 8,
			eventId: 3,
		})
		expect(parse("period=33").periodId).toBe(33)
	})

	test("leaves out invalid values instead of failing", () => {
		expect(parse("zoom=99&at=abc&event=-2&period=1.5")).toEqual({})
		expect(parse(`zoom=0`)).toEqual({})
		expect(parse(`zoom=${MAX_ZOOM_LEVEL}`).zoomLevel).toBe(MAX_ZOOM_LEVEL)
		expect(parse("at=").centerYear).toBeUndefined()
	})

	test("clamps a year outside the timeline", () => {
		expect(parse("at=-99999999999").centerYear).toBe(TIME_CONSTANTS.START_YEAR)
		expect(parse("at=99999").centerYear).toBe(TIME_CONSTANTS.END_YEAR)
	})
})

describe("the debug flag", () => {
	test("is read from a bare or valued debug parameter", () => {
		expect(parse("debug").debug).toBe(true)
		expect(parse("zoom=8&debug=1").debug).toBe(true)
		expect(parse("zoom=8").debug).toBeUndefined()
	})

	test("is written last, without a value", () => {
		const view = {
			centerYear: 0,
			zoomLevel: 8,
			yearsPerPixel: 1,
			isDefaultPosition: false,
			eventId: 3,
			periodId: null,
		}
		expect(formatTimelineUrl({ ...view, debug: true })).toBe(
			"at=0&zoom=8&event=3&debug",
		)
		expect(
			formatTimelineUrl({
				...view,
				isDefaultPosition: true,
				zoomLevel: DEFAULT_ZOOM_LEVEL,
				eventId: null,
				debug: true,
			}),
		).toBe("debug")
	})
})

describe("formatTimelineUrl", () => {
	const base = {
		centerYear: -4_539_876_543.21,
		zoomLevel: 8,
		yearsPerPixel: 10_000,
		isDefaultPosition: false,
		eventId: null,
		periodId: null,
		debug: false,
	}

	test("rounds the year to a pixel and keeps a fixed order", () => {
		expect(formatTimelineUrl(base)).toBe("at=-4539880000&zoom=8")
		expect(formatTimelineUrl({ ...base, eventId: 3 })).toBe(
			"at=-4539880000&zoom=8&event=3",
		)
		expect(formatTimelineUrl({ ...base, periodId: 33 })).toBe(
			"at=-4539880000&zoom=8&period=33",
		)
	})

	test("keeps whole years when a pixel covers less than a year", () => {
		expect(
			formatTimelineUrl({ ...base, centerYear: 1929.4, yearsPerPixel: 0.5 }),
		).toBe("at=1929&zoom=8")
	})

	test("is empty for the default view, but keeps an open card", () => {
		const atStart = {
			...base,
			zoomLevel: DEFAULT_ZOOM_LEVEL,
			isDefaultPosition: true,
		}
		expect(formatTimelineUrl(atStart)).toBe("")
		expect(formatTimelineUrl({ ...atStart, eventId: 1 })).toBe("event=1")
	})

	test("round-trips through parseTimelineUrl", () => {
		const query = formatTimelineUrl({ ...base, eventId: 7 })
		expect(parse(query)).toEqual({
			centerYear: -4_539_880_000,
			zoomLevel: 8,
			eventId: 7,
		})
	})
})

describe("getTimelineHistoryMode", () => {
	const none = { eventId: null, periodId: null }
	const event3 = { eventId: 3, periodId: null }
	const period33 = { eventId: null, periodId: 33 }

	test("adds an entry when a card opens, closes or gives way to another", () => {
		expect(getTimelineHistoryMode(none, event3)).toBe("push")
		expect(getTimelineHistoryMode(event3, none)).toBe("push")
		expect(getTimelineHistoryMode(event3, { eventId: 7, periodId: null })).toBe(
			"push",
		)
		expect(getTimelineHistoryMode(event3, period33)).toBe("push")
		expect(getTimelineHistoryMode(period33, none)).toBe("push")
	})

	test("replaces the entry when only the view moves", () => {
		expect(getTimelineHistoryMode(none, none)).toBe("replace")
		expect(getTimelineHistoryMode(event3, { ...event3 })).toBe("replace")
		expect(getTimelineHistoryMode(period33, { ...period33 })).toBe("replace")
	})

	test("replaces the link's entry until its card has been checked", () => {
		expect(getTimelineHistoryMode(null, event3)).toBe("replace")
		expect(getTimelineHistoryMode(null, none)).toBe("replace")
	})
})
