export function listGrantListEntries(collection) {
	return ['base', 'options'].flatMap((listName) =>
		Array.isArray(collection?.[listName])
			? collection[listName].map((entry, index) => ({ listName, index, entry }))
			: [],
	);
}
