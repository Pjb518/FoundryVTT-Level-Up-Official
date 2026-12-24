import IdBuilder from '#build/lib/IdBuilder.mjs';

export function assignDocumentIds(placements, systemIndex) {
	const takenIds = new Set(systemIndex.existingIds);
	const reassignedIds = [];

	for (const placement of placements) {
		if (placement.isSkipped) continue;

		if (placement.duplicateDecision === 'overwrite') {
			placement.documentId = placement.duplicateMatch.document._id;
			continue;
		}

		const moduleId = placement.moduleDocument.document._id;
		let documentId = moduleId;
		while (!documentId || takenIds.has(documentId)) documentId = IdBuilder.randomId();
		if (documentId !== moduleId)
			reassignedIds.push({
				name: placement.moduleDocument.document.name,
				from: moduleId,
				to: documentId,
			});

		takenIds.add(documentId);
		placement.documentId = documentId;
	}

	return reassignedIds;
}
