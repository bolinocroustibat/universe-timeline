<script lang="ts">
import { currentLocale } from "#lib/stores/localeStore.js"
import { colorScheme, toggleColorScheme } from "#lib/stores/themeStore.js"

const labels = {
	switchToDark: {
		en: "Switch to night mode",
		fr: "Passer en mode nuit",
	},
	switchToLight: {
		en: "Switch to day mode",
		fr: "Passer en mode jour",
	},
	day: { en: "Day", fr: "Jour" },
	night: { en: "Night", fr: "Nuit" },
}

const isDark = $derived($colorScheme === "dark")
const ariaLabel = $derived(
	isDark
		? labels.switchToLight[$currentLocale]
		: labels.switchToDark[$currentLocale],
)
// Shows the mode you switch to, like a link
const buttonText = $derived(
	isDark ? labels.day[$currentLocale] : labels.night[$currentLocale],
)
</script>

<button
	onclick={toggleColorScheme}
	class="text-sm text-muted hover:text-foreground cursor-pointer whitespace-nowrap transition-colors duration-200 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
	aria-label={ariaLabel}
>
	{buttonText}
</button>
