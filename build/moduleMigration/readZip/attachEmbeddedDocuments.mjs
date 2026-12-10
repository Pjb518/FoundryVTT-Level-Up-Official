export function attachEmbeddedDocuments(primaryDocuments, embeddedDocuments) {
	const documentsByKey = new Map();
	for (const [sublevel, documents] of primaryDocuments) {
		for (const [documentKey, document] of documents) {
			documentsByKey.set(`${sublevel}!${documentKey}`, document);
		}
	}
	for (const { sublevel, documentKey, value } of embeddedDocuments) {
		documentsByKey.set(`${sublevel}!${documentKey}`, value);
	}

	const deepestFirst = [...embeddedDocuments].sort(
		(first, second) => second.sublevel.split('.').length - first.sublevel.split('.').length,
	);

	for (const { sublevel, documentKey } of deepestFirst) {
		const sublevelParts = sublevel.split('.');
		const collectionName = sublevelParts.pop();
		const parentKey = documentKey.split('.').slice(0, -1).join('.');
		const parent = documentsByKey.get(`${sublevelParts.join('.')}!${parentKey}`);
		if (!parent || !Array.isArray(parent[collectionName])) continue;

		const embeddedId = documentKey.split('.').at(-1);
		const embeddedDocument = documentsByKey.get(`${sublevel}!${documentKey}`);
		const position = parent[collectionName].indexOf(embeddedId);
		if (position !== -1) parent[collectionName][position] = embeddedDocument;
	}
}
