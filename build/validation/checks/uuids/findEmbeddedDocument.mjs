const collectionByEmbeddedType = {
	Item: 'items',
	ActiveEffect: 'effects',
	JournalEntryPage: 'pages',
	TableResult: 'results',
};

export function findEmbeddedDocument(parentDocument, embeddedParts, { uuid, pack, documentId }) {
	let currentDocument = parentDocument;
	for (const [embeddedType, embeddedId] of embeddedParts) {
		if (!currentDocument) return { document: null };
		const collection = collectionByEmbeddedType[embeddedType];
		if (!collection) {
			return {
				finding: {
					severity: 'error',
					rule: 'uuid-malformed',
					message: `Unknown embedded document type "${embeddedType}" in uuid "${uuid}".`,
				},
			};
		}
		const child = (currentDocument[collection] ?? []).find((entry) => entry?._id === embeddedId);
		if (!child) {
			return {
				finding: {
					severity: 'error',
					rule: 'uuid-embedded-not-found',
					message: `Embedded ${embeddedType} "${embeddedId}" not found in ${pack.type} "${documentId}".`,
				},
			};
		}
		currentDocument = child;
	}
	return { document: currentDocument };
}
