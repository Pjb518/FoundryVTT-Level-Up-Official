export function isBlankValue(value) {
	if (value === null || value === undefined) return true;
	if (typeof value !== 'string') return false;
	const trimmedValue = value.trim();
	return trimmedValue === '' || trimmedValue.toUpperCase() === 'TODO';
}
