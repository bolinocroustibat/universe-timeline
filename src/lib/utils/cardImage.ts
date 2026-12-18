import {
	EVENT_CARD_IMAGE_BAND_PX,
	EVENT_CARD_IMAGE_GAP_PX,
	EVENT_CARD_IMAGE_INSET_X_PX,
} from "#lib/constants/index.js"
import type { CardImage, SupportedLocales } from "#lib/types/index.js"

const IMAGES_PATH = "/images/events/"

/** URLs of a card image: the card's file, and the large one shown when it is clicked */
export function getCardImageUrls(image: CardImage): {
	src: string
	large: string
} {
	return {
		src: `${IMAGES_PATH}${image.file}`,
		large: `${IMAGES_PATH}${image.file.replace(/\.webp$/, "-large.webp")}`,
	}
}

export type CardImageBox = {
	width: number
	height: number
	/** Shown whole, centred on the card's paper; else across the card, cropped */
	inset: boolean
	/** Height taken in the card, its gap to the text included (px) */
	blockHeight: number
}

/**
 * The box of a card image in a card `cardWidth` wide (inside its borders). Cropped, it
 * spans the card and is EVENT_CARD_IMAGE_BAND_PX tall, or less when it is wider than
 * that band; whole (`fit: "contain"`), it keeps its shape, at most that tall and inside
 * side margins.
 */
export function getCardImageBox(
	image: CardImage,
	cardWidth: number,
): CardImageBox {
	const ratio = image.height / image.width
	if (image.fit !== "contain") {
		const height = Math.min(
			EVENT_CARD_IMAGE_BAND_PX,
			Math.round(cardWidth * ratio),
		)
		return {
			width: cardWidth,
			height,
			inset: false,
			blockHeight: height + EVENT_CARD_IMAGE_GAP_PX,
		}
	}
	const maxWidth = cardWidth - 2 * EVENT_CARD_IMAGE_INSET_X_PX
	const height = Math.min(
		EVENT_CARD_IMAGE_BAND_PX,
		Math.round(maxWidth * ratio),
	)
	return {
		width: Math.round(height / ratio),
		height,
		inset: true,
		blockHeight: height + EVENT_CARD_IMAGE_GAP_PX,
	}
}

const PUBLIC_DOMAIN: Record<SupportedLocales, string> = {
	en: "public domain",
	fr: "domaine public",
}

/** The licence as the credit shows it: "public domain" in the card's language, else as is */
export function formatImageLicence(
	licence: string,
	locale: SupportedLocales = "en",
): string {
	return licence === "public domain" ? PUBLIC_DOMAIN[locale] : licence
}

/** The deed of a Creative Commons licence ("CC BY-SA 3.0 IGO"); null for the public domain */
export function getImageLicenceUrl(licence: string): string | null {
	if (licence === "CC0") {
		return "https://creativecommons.org/publicdomain/zero/1.0/"
	}
	const match = licence.match(/^CC (BY(?:-SA)?) (\d\.\d)( IGO)?$/)
	if (!match) return null
	const [, kind, version, igo] = match
	return `https://creativecommons.org/licenses/${kind.toLowerCase()}/${version}/${igo ? "igo/" : ""}`
}

/** An image's credit as the card's sources note shows it: "Image : author · licence" */
export function formatImageCreditLine(
	image: Pick<CardImage, "author" | "licence">,
	locale: SupportedLocales = "en",
): string {
	const label = locale === "fr" ? "Image :" : "Image:"
	return `${label} ${image.author} · ${formatImageLicence(image.licence, locale)}`
}
