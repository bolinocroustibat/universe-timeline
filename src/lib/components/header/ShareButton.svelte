<script lang="ts">
import { SITE_TITLE } from "#lib/constants/site.js"
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * Shares the current view: its URL holds the centre year, the zoom and the open card
 * (timelineUrl.ts). Uses the system share sheet where there is one, otherwise copies
 * the link and says so for a moment. Most useful in the installed app, which has no
 * address bar.
 */

const labels = {
	button: { en: "Share this view", fr: "Partager cette vue" },
	copied: { en: "Link copied", fr: "Lien copié" },
}

const COPIED_NOTICE_MS = 2000

let copied = $state(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function share(): Promise<void> {
	const url = window.location.href
	if (navigator.share) {
		try {
			await navigator.share({ title: SITE_TITLE[$currentLocale], url })
		} catch {
			// Closed by the user
		}
		return
	}
	try {
		await navigator.clipboard.writeText(url)
	} catch {
		return
	}
	copied = true
	clearTimeout(copiedTimer)
	copiedTimer = setTimeout(() => {
		copied = false
	}, COPIED_NOTICE_MS)
}
</script>

<div class="relative">
	<button
		type="button"
		class="header-action grid h-[26px] w-8 place-items-center border border-border cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
		aria-label={labels.button[$currentLocale]}
		title={labels.button[$currentLocale]}
		onclick={share}
	>
		<svg class="h-[18px] w-[18px] overflow-visible" viewBox="0 0 24 24" fill="none" aria-hidden="true">
			<path
				d="M8.6 9.4H6.6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10.8a1 1 0 0 0 1-1v-10a1 1 0 0 0-1-1h-2"
				stroke="currentColor"
				stroke-width="1.3"
				stroke-linecap="round"
			></path>
			<path
				d="M12 2.5v12M8.8 5.7 12 2.5l3.2 3.2"
				stroke="currentColor"
				stroke-width="1.3"
				stroke-linecap="round"
				stroke-linejoin="round"
			></path>
		</svg>
	</button>
	<span
		class="absolute right-0 top-full mt-2 whitespace-nowrap bg-surface-raised border border-foreground shadow-[4px_4px_0_var(--theme-offset-shadow)] z-[9999] px-2 py-1 text-xs text-foreground transition-opacity duration-200 pointer-events-none {copied
			? 'opacity-100'
			: 'opacity-0'}"
		role="status"
	>
		{copied ? labels.copied[$currentLocale] : ""}
	</span>
</div>

<style>
	.header-action {
		color: var(--theme-muted);
	}

	.header-action:hover {
		color: var(--theme-foreground);
	}
</style>
