<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"

/**
 * Opens or closes the help drawer: a square button drawn like StrataToggle, with a "?".
 * `hinted`: on a first visit, a bubble next to it says what it holds; clicking the
 * bubble opens the help. `hintPlacement`: under the button in the header, above it in
 * the navigation dock.
 */
interface Props {
	open: boolean
	hinted?: boolean
	hintPlacement?: "below" | "above"
	onToggle: () => void
}

let {
	open,
	hinted = false,
	hintPlacement = "below",
	onToggle,
}: Props = $props()

const label = { en: "Help", fr: "Aide" }
const hint = {
	en: { title: "How to read the timeline?", body: "It's all explained here." },
	fr: { title: "Comment lire la frise ?", body: "Tout est expliqué ici." },
}
</script>

<span class="relative">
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

	{#if hinted && !open}
		<button
			type="button"
			data-help-hint
			tabindex="-1"
			class="help-hint absolute right-0 z-[9999] cursor-pointer whitespace-nowrap border border-accent bg-surface-raised px-3 py-[7px] text-left font-sans text-[13px] text-foreground"
			class:is-below={hintPlacement === "below"}
			class:is-above={hintPlacement === "above"}
			aria-controls="help-drawer"
			onclick={onToggle}
		>
			<b class="font-semibold">{hint[$currentLocale].title}</b>
			{hint[$currentLocale].body}
		</button>
	{/if}
</span>

<style>
	/* Same states as StrataToggle */
	.help-button {
		color: var(--theme-muted);
	}

	.help-button:hover,
	.help-button.is-active,
	.help-button.is-hinted {
		color: var(--theme-foreground);
	}

	.help-button.is-active {
		background: color-mix(in srgb, var(--theme-accent) 16%, transparent);
		box-shadow: inset 0 -2px 0 var(--theme-accent);
	}

	.help-hint {
		box-shadow: 4px 4px 0 color-mix(in srgb, var(--theme-accent) 30%, transparent);
		animation: help-hint-in 0.25s ease-out;
	}

	.help-hint.is-below {
		top: calc(100% + 9px);
	}

	.help-hint.is-above {
		bottom: calc(100% + 9px);
	}

	/* The bubble's point, centred on the "?" button (32px wide) */
	.help-hint::before {
		content: "";
		position: absolute;
		right: 10px;
		width: 10px;
		height: 10px;
		background: var(--theme-surface-raised);
		border: 0 solid var(--theme-accent);
		transform: rotate(45deg);
	}

	.help-hint.is-below::before {
		top: -6px;
		border-top-width: 1px;
		border-left-width: 1px;
	}

	.help-hint.is-above::before {
		bottom: -6px;
		border-right-width: 1px;
		border-bottom-width: 1px;
	}

	@keyframes help-hint-in {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.help-hint {
			animation: none;
		}
	}
</style>
