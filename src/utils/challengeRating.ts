const FRACTIONS: Record<string, number> = { '1/8': 0.125, '1/4': 0.25, '1/2': 0.5 };

function displayCr(cr: number): string {
	if (!cr) return '0';
	return Object.keys(FRACTIONS).find((text) => FRACTIONS[text] === cr) ?? cr.toString();
}

/** Returns null when the text is neither a whole number nor 1/8, 1/4 or 1/2. */
function parseCr(text: string): number | null {
	const trimmed = text.trim();
	if (/^\d+$/.test(trimmed)) return Number(trimmed);

	return FRACTIONS[trimmed] ?? null;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { displayCr, parseCr };
