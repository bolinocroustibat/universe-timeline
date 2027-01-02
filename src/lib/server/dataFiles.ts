import { parseJsonc } from "#lib/utils/jsonc.js"

/** Reads a data file of static/ on the server, through SvelteKit's `fetch` */
export async function readDataFile<T>(
	fetch: typeof globalThis.fetch,
	path: string,
): Promise<T[]> {
	const response = await fetch(path)
	if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
	return parseJsonc<T[]>(await response.text())
}
