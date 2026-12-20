export function listDocumentItems(document) {
	const embeddedItems = Array.isArray(document?.items) ? document.items : [];
	return [
		{ item: document, pathPrefix: '' },
		...embeddedItems.map((item, index) => ({ item, pathPrefix: `items[${index}].` })),
	];
}
