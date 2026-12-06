import { describe, expect, test } from "bun:test"
import type { GeologicalPeriod } from "#lib/types/index.js"
import {
	buildGeologicalPeriodIndex,
	buildVisibleGeologicalPeriodLayouts,
	GEOLOGICAL_PERIOD_FADE_MIN_WIDTH_PX,
	GEOLOGICAL_PERIOD_TITLE_MIN_HEIGHT_PX,
	GEOLOGICAL_PERIOD_TITLE_MIN_WIDTH_PX,
	GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX,
	GEOLOGICAL_PERIOD_UNFOLDED_MIN_WIDTH_PX,
	geologicalPeriodTitleFits,
	getGeologicalPeriodStartFadeWidth,
	getGeologicalPeriodUnfoldedGeometry,
} from "#lib/utils/geologicalPeriodLayout.js"

describe("getGeologicalPeriodStartFadeWidth", () => {
	const base = {
		start: -443_800_000,
		startUncertainty: 1_500_000,
		leftEdgeYear: -470_000_000,
		hasLeftNeighbour: true,
	}

	test("is the start uncertainty in pixels once wide enough to show", () => {
		expect(
			getGeologicalPeriodStartFadeWidth({ ...base, yearsPerPixel: 100_000 }),
		).toBe(15)
	})

	test("is null below the minimum width, so the boundary stays a line", () => {
		const yearsPerPixel =
			base.startUncertainty / (GEOLOGICAL_PERIOD_FADE_MIN_WIDTH_PX - 1)
		expect(
			getGeologicalPeriodStartFadeWidth({ ...base, yearsPerPixel }),
		).toBeNull()
	})

	test("is null with no neighbour on the left or a start off-screen", () => {
		expect(
			getGeologicalPeriodStartFadeWidth({
				...base,
				yearsPerPixel: 100_000,
				hasLeftNeighbour: false,
			}),
		).toBeNull()
		expect(
			getGeologicalPeriodStartFadeWidth({
				...base,
				yearsPerPixel: 100_000,
				leftEdgeYear: -400_000_000,
			}),
		).toBeNull()
	})
})

describe("getGeologicalPeriodUnfoldedGeometry", () => {
	const base = {
		bandX: 500,
		bandWidth: 60,
		bandTop: 100,
		bandHeight: 50,
		viewportWidth: 1200,
		roomBottom: 800,
		title: "Cryogenian",
		description:
			"Two worldwide glaciations may have covered Earth almost entirely in ice.",
	}

	test("widens a narrow band around its centre and keeps its top edge", () => {
		const g = getGeologicalPeriodUnfoldedGeometry(base)
		expect(g.width).toBe(GEOLOGICAL_PERIOD_UNFOLDED_MIN_WIDTH_PX)
		expect(g.x + g.width / 2).toBe(530)
		expect(g.top).toBe(100)
		expect(g.height).toBeGreaterThan(base.bandHeight)
		expect(g.scrolls).toBe(false)
	})

	test("stays on screen, so its text is never cut by the edge", () => {
		const left = getGeologicalPeriodUnfoldedGeometry({ ...base, bandX: 0 })
		expect(left.x).toBe(GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX)
		const wide = getGeologicalPeriodUnfoldedGeometry({
			...base,
			bandX: 0,
			bandWidth: 1200,
		})
		expect(wide.x).toBe(GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX)
		expect(wide.x + wide.width).toBe(
			1200 - GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX,
		)
	})

	test("keeps the sides of a band wide enough to read", () => {
		const g = getGeologicalPeriodUnfoldedGeometry({
			...base,
			bandX: 200,
			bandWidth: 500,
		})
		expect(g.x).toBe(200)
		expect(g.width).toBe(500)
	})

	test("keeps a tall band's height when its text fits inside", () => {
		const g = getGeologicalPeriodUnfoldedGeometry({
			...base,
			bandWidth: 800,
			bandHeight: 300,
		})
		expect(g.height).toBe(300)
	})

	test("scrolls past the room below", () => {
		const g = getGeologicalPeriodUnfoldedGeometry({
			...base,
			description: "A long description. ".repeat(60),
			roomBottom: 260,
		})
		expect(g.scrolls).toBe(true)
		expect(g.top + g.height).toBe(260 - GEOLOGICAL_PERIOD_UNFOLDED_MARGIN_PX)
	})
})

describe("buildVisibleGeologicalPeriodLayouts", () => {
	const period = (
		id: number,
		parentPeriodId: number | null,
		start: number,
		end: number,
	): GeologicalPeriod => ({
		id,
		parentPeriodId,
		start,
		end,
		startUncertainty: 0,
		endUncertainty: 0,
		duration: end - start,
		name: { en: `P${id}`, fr: `P${id}` },
		description: { en: "", fr: "" },
		color: "#888888",
		image: null,
	})
	// Data order on purpose not sorted: the index sorts each band once
	const index = buildGeologicalPeriodIndex([
		period(1, null, -1000, 0),
		period(12, 1, -500, -200),
		period(11, 1, -1000, -500),
		period(13, 1, -200, 0),
		period(121, 12, -500, -300),
	])

	test("gives each visible period its visible neighbours in its band", () => {
		const layouts = buildVisibleGeologicalPeriodLayouts(index, -600, -100)
		const middle = layouts.find((layout) => layout.id === 12)
		expect(middle?.depth).toBe(1)
		expect(middle?.leftGeologicalPeriod?.id).toBe(11)
		expect(middle?.rightGeologicalPeriod?.id).toBe(13)
	})

	test("marks every ancestor of a visible period, and only those", () => {
		const layouts = buildVisibleGeologicalPeriodLayouts(index, -250, -100)
		const byId = new Map(layouts.map((layout) => [layout.id, layout]))
		expect(byId.get(1)?.hasVisibleDescendants).toBe(true)
		expect(byId.get(12)?.hasVisibleDescendants).toBe(false)
		expect(byId.has(121)).toBe(false)
	})
})

describe("geologicalPeriodTitleFits", () => {
	test("names a thin but wide band (one line of title fits)", () => {
		expect(geologicalPeriodTitleFits(203, 33)).toBe(true)
	})

	test("leaves a band unnamed below the minimum height or width", () => {
		expect(
			geologicalPeriodTitleFits(300, GEOLOGICAL_PERIOD_TITLE_MIN_HEIGHT_PX - 1),
		).toBe(false)
		expect(
			geologicalPeriodTitleFits(GEOLOGICAL_PERIOD_TITLE_MIN_WIDTH_PX - 1, 100),
		).toBe(false)
	})
})
