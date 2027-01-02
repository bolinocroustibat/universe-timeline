<script lang="ts">
import type { Snippet } from "svelte"
import Footer from "#lib/components/footer/Footer.svelte"
import Header from "#lib/components/header/Header.svelte"
import RotateHint from "#lib/components/RotateHint.svelte"
import TitleFlash from "#lib/components/TitleFlash.svelte"
import { SITE_DESCRIPTION, SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import type { SupportedLocales } from "#lib/types/index.js"
import {
	isSupportedLocale,
	localePath,
	SUPPORTED_LOCALES,
} from "#lib/utils/locale.js"
import { page } from "$app/state"
import "../app.css"

let { children }: { children: Snippet } = $props()

// The /fr or /en path decides the locale (an error page, without one, is in English)
const routeLocale = (): SupportedLocales => {
	const lang = page.params.lang
	return isSupportedLocale(lang) ? lang : "en"
}

// Set before the page renders, so the server renders the right language. The store is
// a module singleton, but a server render is synchronous: each request sets it before
// reading it, and no other request runs in between
currentLocale.set(routeLocale())
// After a client-side navigation to the other locale
$effect.pre(() => {
	currentLocale.set(routeLocale())
})
</script>

<svelte:head>
	<!-- The timeline's page writes its own, for the card of its link -->
	{#if !page.data.preview}
		<title>{SITE_TITLE[$currentLocale]}</title>
		<meta name="description" content={SITE_DESCRIPTION[$currentLocale]} />
	{/if}
	<link rel="manifest" href="/manifest-{$currentLocale}.webmanifest" />
	{#each SUPPORTED_LOCALES as locale}
		<link rel="alternate" hreflang={locale} href="{page.url.origin}{localePath(locale, page.data.preview?.search)}" />
	{/each}
	<link rel="alternate" hreflang="x-default" href="{page.url.origin}/" />
</svelte:head>

<!-- As high as the visible viewport (h-dvh), so the browser's toolbars on a phone hide
     nothing of the page -->
<div class="landscape-required main-container relative h-dvh bg-background flex flex-col">
	<Header />
	<TitleFlash />
	{@render children()}
	<Footer />
</div>

<!-- Outside the turned container, so it is drawn upright -->
<RotateHint />
