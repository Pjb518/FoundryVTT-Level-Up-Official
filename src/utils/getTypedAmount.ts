/**
 * Reads a typed amount, either a number or a change such as +5 or -1.
 *
 * Gets null for anything else, and never goes below zero.
 */
function getTypedAmount(text: string, previous: number): number | null {
	const expression = text.replaceAll(' ', '');
	if (!/^[+-]?\d+([+-]\d+)*$/.test(expression)) return null;

	const terms = expression.match(/[+-]?\d+/g) ?? [];
	const start = /^[+-]/.test(expression) ? previous : 0;

	return Math.max(
		terms.reduce((sum, term) => sum + Number(term), start),
		0,
	);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getTypedAmount };
