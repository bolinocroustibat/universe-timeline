<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * Opens or closes the help drawer: a square button drawn like StrataToggle, with a "?".
 * `hinted`: a halo pulses around it, to point it out on a first visit.
 */
interface Props {
	open: boolean
	hinted?: boolean
	onToggle: () => void
}

let { open, hinted = false, onToggle }: Props = $props()

const label = { en: "Help", fr: "Aide" }
</script>

<button
	type="button"
	class="help-button grid h-[26px] w-8 place-items-center border border-border cursor-pointer font-serif text-[15px] font-semibold leading-none transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-accent"
	class:is-active={open}
	class:is-hinted={hinted && !open}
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

	/* First visit: a ring in the accent ink widens and fades, until the first click */
	.help-button.is-hinted {
		position: relative;
		color: var(--theme-foreground);
		border-color: var(--theme-accent);
	}

	.help-button.is-hinted::after {
		content: "";
		position: absolute;
		inset: -1px;
		border: 1px solid var(--theme-accent);
		pointer-events: none;
		animation: help-hint 1.8s ease-out infinite;
	}

	@keyframes help-hint {
		from {
			inset: -1px;
			opacity: 0.9;
		}
		to {
			inset: -9px;
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.help-button.is-hinted::after {
			animation: none;
			inset: -4px;
			opacity: 0.6;
		}
	}

	.help-button.is-active {
		background: color-mix(in srgb, var(--theme-accent) 16%, transparent);
		box-shadow: inset 0 -2px 0 var(--theme-accent);
	}
</style>
