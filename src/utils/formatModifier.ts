/** Writes a modifier with its sign, using the true minus sign. */
function formatModifier(value: number): string {
	return value < 0 ? `−${Math.abs(value)}` : `+${value}`;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { formatModifier };
