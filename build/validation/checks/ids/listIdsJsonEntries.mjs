export function* listIdsJsonEntries(node, keyPath = []) {
	if (typeof node === 'string') {
		yield { id: node, keyPath: keyPath.join('.') };
		return;
	}
	if (!node || typeof node !== 'object') return;
	for (const [key, child] of Object.entries(node))
		yield* listIdsJsonEntries(child, [...keyPath, key]);
}
