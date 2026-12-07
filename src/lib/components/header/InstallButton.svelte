<script lang="ts">
import { installMode, promptInstall } from "#lib/stores/installStore.js"
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * Installs the timeline as an app: a phone with an arrow coming down into it, drawn
 * like the other header buttons. Chrome and Edge show their own prompt; on an iPhone or
 * iPad, which have no install API, a note explains the way through Safari's share sheet.
 * Hidden once installed, and where the browser cannot install.
 */

const labels = {
	button: { en: "Install the app", fr: "Installer l'app" },
	iosTitle: { en: "Install the app", fr: "Installer l'app" },
	iosSteps: {
		en: ["In Safari, tap the Share button", "then “Add to Home Screen”."],
		fr: [
			"Dans Safari, touchez le bouton Partager",
			"puis « Sur l'écran d'accueil ».",
		],
	},
}

let isOpen = $state(false)
let containerRef: HTMLDivElement | undefined = $state()
let buttonRef: HTMLButtonElement | undefined = $state()

function handleClick(): void {
	if ($installMode === "prompt") promptInstall()
	else isOpen = !isOpen
}

function handleClickOutside(event: MouseEvent): void {
	if (containerRef && !containerRef.contains(event.target as Node)) {
		isOpen = false
	}
}

function handleKeydown(event: KeyboardEvent): void {
	if (isOpen && event.key === "Escape") {
		isOpen = false
		buttonRef?.focus()
	}
}
</script>

<svelte:document onclick={handleClickOutside} onkeydown={handleKeydown} />

{#if $installMode}
	<div class="relative" bind:this={containerRef}>
		<button
			bind:this={buttonRef}
			type="button"
			class="header-action grid h-[26px] w-8 place-items-center border border-border cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
			aria-label={labels.button[$currentLocale]}
			aria-expanded={$installMode === "ios" ? isOpen : undefined}
			title={labels.button[$currentLocale]}
			onclick={handleClick}
		>
			<svg class="h-[18px] w-[18px] overflow-visible" viewBox="0 0 24 24" fill="none" aria-hidden="true">
				<path
					d="M9 3.5H7.6a1.6 1.6 0 0 0-1.6 1.6v13.8a1.6 1.6 0 0 0 1.6 1.6h8.8a1.6 1.6 0 0 0 1.6-1.6V5.1a1.6 1.6 0 0 0-1.6-1.6H15"
					stroke="currentColor"
					stroke-width="1.3"
					stroke-linecap="round"
				></path>
				<path d="M10.6 18h2.8" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"></path>
				<path
					d="M12 1.5v11M8.8 9.6 12 12.8l3.2-3.2"
					stroke="currentColor"
					stroke-width="1.3"
					stroke-linecap="round"
					stroke-linejoin="round"
				></path>
			</svg>
		</button>

		{#if isOpen && $installMode === "ios"}
			<div
				class="absolute right-0 mt-2 w-60 bg-surface-raised border border-foreground shadow-[4px_4px_0_var(--theme-offset-shadow)] z-[9999] px-3 py-2.5 text-sm text-foreground"
				role="note"
			>
				<p class="font-serif font-semibold">{labels.iosTitle[$currentLocale]}</p>
				<p class="mt-1 text-muted">
					{labels.iosSteps[$currentLocale][0]}
					<svg class="inline-block h-4 w-4 -mt-1 text-foreground" viewBox="0 0 24 24" fill="none" aria-hidden="true">
						<path
							d="M8.5 9.5H6.5v11h11v-11h-2M12 3v11M8.8 6.2 12 3l3.2 3.2"
							stroke="currentColor"
							stroke-width="1.5"
							stroke-linecap="round"
							stroke-linejoin="round"
						></path>
					</svg>
					{labels.iosSteps[$currentLocale][1]}
				</p>
			</div>
		{/if}
	</div>
{/if}

<style>
	.header-action {
		color: var(--theme-muted);
	}

	.header-action:hover {
		color: var(--theme-foreground);
	}
</style>
