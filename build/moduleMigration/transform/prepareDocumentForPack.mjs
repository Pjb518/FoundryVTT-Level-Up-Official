export function prepareDocumentForPack(placement, productKey) {
	const document = structuredClone(placement.moduleDocument.document);
	document._id = placement.documentId;
	document.folder = null;

	const applySource = (sourceDocument) => {
		if (sourceDocument?.system) sourceDocument.system.source = productKey;
	};

	if (
		placement.moduleDocument.documentType === 'Item' ||
		placement.moduleDocument.documentType === 'Actor'
	) {
		applySource(document);
	}
	if (placement.moduleDocument.documentType === 'Actor') {
		for (const embeddedItem of document.items ?? []) applySource(embeddedItem);
	}

	const isClassFeature = placement.packFolder === 'classFeatures' && document.system;
	if (isClassFeature && placement.classSlug && !document.system.classes) {
		document.system.classes = placement.classSlug;
	}

	return document;
}
