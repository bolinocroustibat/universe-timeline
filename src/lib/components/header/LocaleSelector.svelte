<script lang="ts">
import {
	currentLocale,
	getLocaleName,
	rememberLocale,
} from "#lib/stores/localeStore.js"
import type { SupportedLocales } from "#lib/types/index.js"
import { localePath, SUPPORTED_LOCALES } from "#lib/utils/locale.js"
import { goto } from "$app/navigation"

/**
 * `compact`: the language's code ("FR") in a square button, its menu opening upwards,
 * for the navigation dock on small screens (DockTools).
 */
let { compact = false }: { compact?: boolean } = $props()

let isOpen = $state(false)
let dropdownRef: HTMLDivElement | undefined
let buttonRef: HTMLButtonElement | undefined

const label = { en: "Language: ", fr: "Langue : " }

const locales = SUPPORTED_LOCALES

function toggleDropdown() {
	isOpen = !isOpen
}

// Go to the same view in the other locale's path. The same route, so the timeline is
// not remounted and keeps its view. The address bar, not page.url, holds the current
// query string (Main.svelte writes it with a shallow replaceState)
function selectLocale(locale: SupportedLocales): void {
	isOpen = false
	if (locale === $currentLocale) return
	rememberLocale(locale)
	goto(localePath(locale, window.location.search), {
		replace: true,
		reset: false,
	})
}

// Close dropdown when clicking outside
function handleClickOutside(event: MouseEvent) {
	if (dropdownRef && !dropdownRef.contains(event.target as Node)) {
		isOpen = false
	}
}

// Escape closes the menu and gives focus back to its button
function handleKeydown(event: KeyboardEvent) {
	if (isOpen && event.key === "Escape") {
		isOpen = false
		buttonRef?.focus()
	}
}
</script>

<svelte:document onclick={handleClickOutside} onkeydown={handleKeydown} />

<div class="relative" bind:this={dropdownRef}>
	<!-- Locale Button -->
	<button
		type="button"
		bind:this={buttonRef}
		onclick={toggleDropdown}
		aria-expanded={isOpen}
		aria-controls="locale-menu"
		class={compact
			? "grid h-[26px] w-8 place-items-center border border-border text-[11px] font-semibold cursor-pointer text-muted transition-colors duration-200 hover:text-foreground"
			: "flex items-center gap-1 py-0.5 text-sm cursor-pointer text-foreground border-b border-foreground transition-colors duration-200 hover:text-accent hover:border-accent"}
		aria-label="{label[$currentLocale]}{getLocaleName($currentLocale)}"
	>
		{#if compact}
			{$currentLocale.toUpperCase()}
		{:else}
			<span>{getLocaleName($currentLocale)}</span>
			<svg
				class="w-3.5 h-3.5 transition-transform duration-200 {isOpen ? 'rotate-180' : ''}"
				aria-hidden="true"
				fill="none"
				stroke="currentColor"
				viewBox="0 0 24 24"
			>
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
			</svg>
		{/if}
	</button>

	<!-- Dropdown Menu -->
	{#if isOpen}
		<div
			id="locale-menu"
			class="absolute right-0 {compact ? 'bottom-full mb-2' : 'mt-2'} min-w-36 bg-surface-raised border border-foreground shadow-[4px_4px_0_var(--theme-offset-shadow)] z-[9999]"
		>
			<div class="py-1">
				{#each locales as locale}
					<button
						type="button"
						lang={locale}
						aria-current={locale === $currentLocale}
						onclick={() => selectLocale(locale)}
						class="w-full flex items-center justify-between px-4 py-2 text-sm cursor-pointer text-muted hover:text-foreground hover:bg-surface transition-colors duration-200 {locale === $currentLocale ? 'text-foreground font-medium' : ''}"
					>
						<span>{getLocaleName(locale)}</span>
						{#if locale === $currentLocale}
							<svg class="w-4 h-4 ml-1" aria-hidden="true" fill="currentColor" viewBox="0 0 20 20">
								<path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
							</svg>
						{/if}
					</button>
				{/each}
			</div>
		</div>
	{/if}
</div>
