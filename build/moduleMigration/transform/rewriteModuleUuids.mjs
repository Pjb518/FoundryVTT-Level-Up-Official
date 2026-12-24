import { forEachString } from '#moduleMigration/shared/forEachString.mjs';

export function rewriteModuleUuids(document, uuidMap, moduleId) {
	const escapedModuleId = moduleId.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
	const legacyLinkPattern = new RegExp(
		`@Compendium\\[${escapedModuleId}\\.([\\w-]+)\\.([A-Za-z0-9]{16})\\]`,
		'g',
	);
	const uuidPattern = new RegExp(
		`Compendium\\.${escapedModuleId}\\.([\\w-]+)\\.(?:(?:Item|Actor|JournalEntry|RollTable|Adventure|Scene|Macro|Cards|Playlist)\\.)?([A-Za-z0-9]{16})`,
		'g',
	);

	let rewriteCount = 0;
	const replaceKnownUuid = (original, packName, documentId, format) => {
		const targetUuid = uuidMap.get(`${packName}.${documentId}`);
		if (!targetUuid) return original;
		rewriteCount += 1;
		return format(targetUuid);
	};

	forEachString(document, (text) =>
		text
			.replace(legacyLinkPattern, (original, packName, documentId) =>
				replaceKnownUuid(original, packName, documentId, (targetUuid) => `@UUID[${targetUuid}]`),
			)
			.replace(uuidPattern, (original, packName, documentId) =>
				replaceKnownUuid(original, packName, documentId, (targetUuid) => targetUuid),
			),
	);

	return rewriteCount;
}
