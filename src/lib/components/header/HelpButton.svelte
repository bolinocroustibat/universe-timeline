<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"

/** Opens or closes the help drawer: a square button drawn like StrataToggle, with a "?". */
interface Props {
	open: boolean
	onToggle: () => void
}

let { open, onToggle }: Props = $props()

const label = { en: "Help", fr: "Aide" }
</script>

<button
	type="button"
	class="help-button grid h-[26px] w-8 place-items-center border border-border cursor-pointer font-serif text-[15px] font-semibold leading-none transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
	class:is-active={open}
	aria-expanded={open}
	aria-controls="help-drawer"
	aria-label={label[$currentLocale]}
	title={label[$currentLocale]}
	onclick={onToggle}
>
	?
</button>

<style>
	/* Same states as StrataToggle */
	.help-button {
		color: var(--theme-muted);
	}

	.help-button:hover,
	.help-button.is-active {
		color: var(--theme-foreground);
	}

	.help-button.is-active {
		background: color-mix(in srgb, var(--theme-accent) 16%, transparent);
		box-shadow: inset 0 -2px 0 var(--theme-accent);
	}
</style>
