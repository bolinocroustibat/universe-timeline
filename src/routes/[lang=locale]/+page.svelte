<script lang="ts">
import Main from "#lib/components/main/Main.svelte"
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"
import { page } from "$app/state"
import type { PageProps } from "./$types"

let { data }: PageProps = $props()
</script>

<svelte:head>
	<link rel="preload" href="/events.jsonc" as="fetch" crossorigin="anonymous" />
	<link rel="preload" href="/geologicalPeriods.jsonc" as="fetch" crossorigin="anonymous" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITE_TITLE[$currentLocale]} />
	<meta property="og:url" content={page.url.href} />
	<meta property="og:title" content={data.preview.title} />
	<meta property="og:description" content={data.preview.description} />
	{#if data.preview.image}
		<meta property="og:image" content={data.preview.image.url} />
		<meta property="og:image:width" content={String(data.preview.image.width)} />
		<meta property="og:image:height" content={String(data.preview.image.height)} />
		<meta property="og:image:alt" content={data.preview.image.alt} />
		<meta name="twitter:card" content="summary_large_image" />
	{:else}
		<meta property="og:image" content="{page.url.origin}/icons/icon-512.png" />
		<meta name="twitter:card" content="summary" />
	{/if}
</svelte:head>

<Main />
