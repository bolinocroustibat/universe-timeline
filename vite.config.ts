import { execSync } from "node:child_process"
import { sentrySvelteKit } from "@sentry/sveltekit/vite"
import adapter from "@sveltejs/adapter-bun"
import { sveltekit } from "@sveltejs/kit/vite"
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"
import packageJson from "./package.json" with { type: "json" }

function readAppVersion(): string {
	if (process.env.APP_VERSION) return process.env.APP_VERSION
	try {
		return execSync("git describe --tags", {
			stdio: ["ignore", "pipe", "ignore"],
		})
			.toString()
			.trim()
	} catch {
		return "dev"
	}
}

const appVersion = readAppVersion()

export default defineConfig({
	plugins: [
		sentrySvelteKit({
			org: "adrien-carpentier",
			project: packageJson.name,
			release: {
				name: appVersion,
			},
		}),
		sveltekit({
			preprocess: vitePreprocess(),
			adapter: adapter(),
		}),
		tailwindcss(),
	],
	define: {
		__APP_VERSION__: JSON.stringify(appVersion),
	},
})
