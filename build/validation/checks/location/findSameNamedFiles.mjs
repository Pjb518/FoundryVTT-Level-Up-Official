function toBaseName(file) {
	return file
		.split('/')
		.pop()
		.replace(/\.json$/, '')
		.toLowerCase();
}

function toComparableName(name) {
	return String(name ?? '')
		.trim()
		.toLowerCase();
}

function addToIndex(index, key, entry) {
	if (!index.has(key)) index.set(key, []);
	index.get(key).push(entry);
}

const indexesByRun = new WeakMap();

function findFolderIndex(documentsByPack, folder) {
	if (!indexesByRun.has(documentsByPack)) indexesByRun.set(documentsByPack, new Map());
	const indexesByFolder = indexesByRun.get(documentsByPack);
	if (!indexesByFolder.has(folder)) {
		const entriesByBaseName = new Map();
		const entriesByName = new Map();
		for (const entry of documentsByPack.get(folder) ?? []) {
			addToIndex(entriesByBaseName, toBaseName(entry.file), entry);
			addToIndex(entriesByName, toComparableName(entry.doc?.name), entry);
		}
		indexesByFolder.set(folder, { entriesByBaseName, entriesByName });
	}
	return indexesByFolder.get(folder);
}

export function findSameNamedFiles(doc, context, folder) {
	const { entriesByBaseName, entriesByName } = findFolderIndex(context.documentsByPack, folder);
	return [
		...new Set([
			...(entriesByBaseName.get(toBaseName(context.file)) ?? []),
			...(entriesByName.get(toComparableName(doc.name)) ?? []),
		]),
	];
}
