/** Parses a status change value, which is an array, a JSON string or a single-quoted string */
function parseStatusValue(value: unknown): string[] {
	let parsed = value;

	if (typeof value === 'string') {
		try {
			parsed = JSON.parse(value.replaceAll("'", '"'));
		} catch {
			parsed = value;
		}
	}

	return [parsed].flat().filter((id): id is string => typeof id === 'string' && !!id);
}

// Exports

export default parseStatusValue;
