/**
 * Parses JSONC (JSON with comments), as used by the timeline data files.
 *
 * Removes `// line` and `/* block *\/` comments and trailing commas, leaving
 * string contents untouched (e.g. URLs containing "//"), then uses JSON.parse.
 */
export function parseJsonc<T = unknown>(text: string): T {
	let output = ""
	let inString = false
	let i = 0

	while (i < text.length) {
		const char = text[i]
		const next = text[i + 1]

		if (inString) {
			output += char
			if (char === "\\") {
				// Keep the escaped character as-is (handles \" inside strings)
				output += next ?? ""
				i += 2
				continue
			}
			if (char === '"') inString = false
			i++
			continue
		}

		if (char === '"') {
			inString = true
			output += char
			i++
			continue
		}

		if (char === "/" && next === "/") {
			while (i < text.length && text[i] !== "\n") i++
			continue
		}

		if (char === "/" && next === "*") {
			const end = text.indexOf("*/", i + 2)
			i = end === -1 ? text.length : end + 2
			continue
		}

		output += char
		i++
	}

	// Trailing commas before a closing bracket/brace (outside strings, comments already gone)
	const withoutTrailingCommas = output.replace(
		/,(\s*[}\]])|("(?:[^"\\]|\\.)*")/g,
		(match, closing: string | undefined, quoted: string | undefined) =>
			quoted ?? closing ?? match,
	)

	return JSON.parse(withoutTrailingCommas) as T
}
