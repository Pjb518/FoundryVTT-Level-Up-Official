import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

// Compares against the newest stamp, so packs may lag behind migrations until a release
export function checkMigrationVersion(doc, context) {
	const expected = context.packVersion;
	if (!expected || !['Item', 'Actor'].includes(context.packType)) return [];

	return listVersionedDocuments(doc).flatMap(({ document, pathPrefix }) => {
		const version = document.system?.migrationData?.version;
		if (version === expected) return [];

		return [
			{
				severity: 'warn',
				rule: 'migration-version-outdated',
				path: `${pathPrefix}system.migrationData.version`,
				message: `"${document.name}" is at version ${version ?? 'none'}, the packs are at ${expected}.`,
			},
		];
	});
}

function listVersionedDocuments(doc) {
	return listDocumentItems(doc).flatMap(({ item, pathPrefix }) => [
		{ document: item, pathPrefix },
		...(item.effects ?? []).map((effect, index) => ({
			document: effect,
			pathPrefix: `${pathPrefix}effects[${index}].`,
		})),
	]);
}
