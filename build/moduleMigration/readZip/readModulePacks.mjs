import path from 'node:path';

import { readLevelDbPack } from '#moduleMigration/readZip/readLevelDbPack.mjs';

const DOCUMENT_TYPE_BY_SUBLEVEL = {
	items: 'Item',
	actors: 'Actor',
	journal: 'JournalEntry',
	tables: 'RollTable',
};

export async function readModulePacks(modulePath, manifest) {
	const moduleDocuments = [];
	const moduleFolders = new Map();
	const supportedPackTypes = new Set(Object.values(DOCUMENT_TYPE_BY_SUBLEVEL));
	const skippedPacks = (manifest.packs ?? [])
		.filter((pack) => !supportedPackTypes.has(pack.type))
		.map((pack) => `${pack.name} (${pack.type} pack)`);

	for (const pack of manifest.packs ?? []) {
		if (!supportedPackTypes.has(pack.type)) continue;
		const primaryDocuments = await readLevelDbPack(path.join(modulePath, pack.path));

		for (const folder of primaryDocuments.get('folders')?.values() ?? []) {
			moduleFolders.set(folder._id, folder);
		}

		for (const [sublevel, documentType] of Object.entries(DOCUMENT_TYPE_BY_SUBLEVEL)) {
			for (const document of primaryDocuments.get(sublevel)?.values() ?? []) {
				moduleDocuments.push({
					moduleUuid: `Compendium.${manifest.id}.${pack.name}.${documentType}.${document._id}`,
					modulePackName: pack.name,
					documentType,
					document,
				});
			}
		}
	}

	return { moduleDocuments, moduleFolders, skippedPacks };
}
