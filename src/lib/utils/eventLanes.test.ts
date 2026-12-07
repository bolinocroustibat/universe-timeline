import { describe, expect, test } from "bun:test"
import {
	type LaneParams,
	makeRoomForUnfoldedCard,
	type PushableCard,
	placeEventsInLanes,
} from "#lib/utils/eventLanes.js"

const params: LaneParams = {
	openCeiling: 600,
	ceilingUnderPeriods: 600,
	periodsStartX: Number.POSITIVE_INFINITY,
	cardHeight: 50,
	peekGap: 8,
}

/** A 200px-wide card at `left`, its bottom edge `bottom` px above the stage floor */
function card(left: number, bottom: number): PushableCard {
	return {
		shape: "point",
		collisionLeft: left,
		collisionRight: left + 200,
		cardLeft: left,
		cardRight: left + 200,
		bottom,
	}
}

// A pile of three cards 58px apart; the lowest unfolds to 300px wide, 200px high
const pile = [card(100, 40), card(120, 98), card(140, 156)]
const unfolded = { left: 50, right: 350, bottom: 40, top: 240 }

const gap8 = { preferred: 8, min: 8 }

describe("makeRoomForUnfoldedCard", () => {
	test("uses the preferred clearance when there is room, less under a ceiling", () => {
		const roomy = makeRoomForUnfoldedCard(
			pile,
			0,
			unfolded,
			{ preferred: 40, min: 8 },
			params,
		)
		expect(roomy[1]).toBe(280)
		// Ceiling 310: a card can rise to 260 at most, so the clearance shrinks to 20
		const low = { ...params, openCeiling: 310 }
		const tight = makeRoomForUnfoldedCard(
			pile,
			0,
			unfolded,
			{ preferred: 40, min: 8 },
			low,
		)
		expect(tight[1]).toBe(260)
	})

	test("lifts the covered cards above the unfolded card, keeping their spacing", () => {
		const bottoms = makeRoomForUnfoldedCard(pile, 0, unfolded, gap8, params)
		expect(bottoms).toEqual([40, 248, 306])
	})

	test("leaves alone the cards below it and beside it", () => {
		const cards = [...pile, card(600, 98), card(0, 20)]
		const bottoms = makeRoomForUnfoldedCard(cards, 0, unfolded, gap8, params)
		expect(bottoms[3]).toBe(98)
		expect(bottoms[4]).toBe(20)
	})

	test("pushes a card beside the folded card that the wider unfolded card covers", () => {
		const cards = [card(100, 40), card(320, 40)]
		const bottoms = makeRoomForUnfoldedCard(cards, 0, unfolded, gap8, params)
		expect(bottoms[1]).toBe(248)
	})

	test("takes along the cards resting on a pushed card, even outside the unfolded width", () => {
		const cards = [...pile, card(330, 214)]
		const bottoms = makeRoomForUnfoldedCard(cards, 0, unfolded, gap8, params)
		expect(bottoms[3]).toBe(364)
	})

	test("compresses the pushed cards under the ceiling", () => {
		const low = { ...params, openCeiling: 340 }
		const bottoms = makeRoomForUnfoldedCard(pile, 0, unfolded, gap8, low)
		expect(bottoms[1]).toBe(248)
		// The highest stops at its ceiling: 340 - 50
		expect(bottoms[2]).toBe(290)
	})

	test("moves nothing when there isn't room above for even one card", () => {
		const tight = { ...params, openCeiling: 290 }
		const bottoms = makeRoomForUnfoldedCard(pile, 0, unfolded, gap8, tight)
		expect(bottoms).toEqual([40, 98, 156])
	})

	test("keeps the same gap above the unfolded card when a neighbouring pile is pushed too", () => {
		// A card of the next pile at the unfolded card's own height, under the wider card
		const cards = [...pile, card(320, 40)]
		const bottoms = makeRoomForUnfoldedCard(cards, 0, unfolded, gap8, params)
		expect(bottoms[1]).toBe(248)
		expect(bottoms[3]).toBe(248)
	})

	test("never moves a card down", () => {
		const cards = [card(100, 40), card(120, 400)]
		const bottoms = makeRoomForUnfoldedCard(cards, 0, unfolded, gap8, params)
		expect(bottoms[1]).toBe(400)
	})
})

describe("placeEventsInLanes", () => {
	test("spreads a column lifted by a fanned-out pile under its ceiling, no two cards at one height", () => {
		// The pile at the right edge at zoom 4 around -1.1 Ga: 55 cards in a column on
		// top of cards fanned out to the left, all under the periods band
		const columnLefts = Array(55).fill(1191)
		const fannedLefts = [
			1161, 1147, 1130, 1130, 1055, 1051, 1038, 1011, 995, 965, 958, 941, 1171,
			1161, 1144, 1128, 867,
		]
		const drafts = [...columnLefts, ...fannedLefts].map((left) => ({
			collisionLeft: left,
			collisionRight: left + 200,
		}))
		const { markerHeightByIndex } = placeEventsInLanes(drafts, {
			...params,
			ceilingUnderPeriods: 330,
			periodsStartX: 0,
		})
		const columnHeights = columnLefts.map(
			(_, index) => markerHeightByIndex.get(index) ?? 0,
		)
		expect(new Set(columnHeights).size).toBe(columnLefts.length)
	})
})
