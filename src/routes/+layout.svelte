<script lang="ts">
import { onMount } from "svelte"
import Footer from "#lib/components/footer/Footer.svelte"
import Header from "#lib/components/header/Header.svelte"
import RotateHint from "#lib/components/RotateHint.svelte"
import { SITE_DESCRIPTION, SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import "../app.css"

// The app now shows the right locale: reveal the page app.html hid to avoid a flash
// of the English server render
onMount(() => {
	document.documentElement.removeAttribute("data-locale-pending")
})
</script>

<svelte:head>
	<title>{SITE_TITLE[$currentLocale]}</title>
	<meta name="description" content={SITE_DESCRIPTION[$currentLocale]} />
</svelte:head>

<div class="landscape-required main-container min-h-screen bg-background flex flex-col">
	<Header />
	<slot />
	<Footer />
</div>

<!-- Outside the turned container, so it is drawn upright -->
<RotateHint />
