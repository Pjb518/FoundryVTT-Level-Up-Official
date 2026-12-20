export function collectIdsByPath(node, pathParts = [], idsByPath = new Map()) {
	if (typeof node === 'string') idsByPath.set(pathParts.join('/').toLowerCase(), node);
	else if (node && typeof node === 'object') {
		for (const [key, child] of Object.entries(node)) {
			collectIdsByPath(child, [...pathParts, key], idsByPath);
		}
	}
	return idsByPath;
}
