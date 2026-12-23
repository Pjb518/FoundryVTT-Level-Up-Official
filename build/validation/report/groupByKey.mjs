export function groupByKey(items, readKey) {
	const groups = new Map();
	for (const item of items) {
		const key = readKey(item);
		if (!groups.has(key)) groups.set(key, []);
		groups.get(key).push(item);
	}
	return [...groups].sort(
		([firstKey, firstItems], [secondKey, secondItems]) =>
			firstItems.length - secondItems.length || firstKey.localeCompare(secondKey),
	);
}
