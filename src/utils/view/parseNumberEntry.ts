/**
 * Reads a typed number, where a leading "+" or "-" changes the current value.
 *
 * Returns null when the text is not a whole number.
 */
function parseNumberEntry(text: string): NumberEntry | null {
	const trimmed = text.trim();
	if (!/^[+-]?\d+$/.test(trimmed)) return null;

	return { value: Number(trimmed), isDelta: /^[+-]/.test(trimmed) };
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type NumberEntry = {
	value: number;
	isDelta: boolean;
};

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { type NumberEntry, parseNumberEntry };
