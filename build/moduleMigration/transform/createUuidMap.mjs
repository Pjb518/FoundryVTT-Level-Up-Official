export function createUuidMap(placements, systemPacks) {
	const uuidMap = new Map();

	for (const placement of placements) {
		const { modulePackName, document, documentType } = placement.moduleDocument;
		const isUsingExisting = placement.duplicateDecision === 'existing';
		const packFolder = isUsingExisting
			? placement.duplicateMatch.relativePath.split('/')[0]
			: placement.packFolder;
		const documentId = isUsingExisting
			? placement.duplicateMatch.document._id
			: placement.documentId;
		const { packName } = systemPacks.get(packFolder);

		uuidMap.set(
			`${modulePackName}.${document._id}`,
			`Compendium.a5e.${packName}.${documentType}.${documentId}`,
		);
	}

	return uuidMap;
}
