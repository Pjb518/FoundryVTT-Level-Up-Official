export function isSortedAlphabetically(keys) {
	return keys.every(
		(key, index) =>
			index === 0 || keys[index - 1].localeCompare(key, 'en', { sensitivity: 'base' }) <= 0,
	);
}
