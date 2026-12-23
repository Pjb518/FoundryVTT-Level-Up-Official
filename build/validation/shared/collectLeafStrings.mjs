export function collectLeafStrings(node, leafStrings = new Set()) {
	if (typeof node === 'string') leafStrings.add(node);
	else if (node && typeof node === 'object') {
		for (const child of Object.values(node)) collectLeafStrings(child, leafStrings);
	}
	return leafStrings;
}
