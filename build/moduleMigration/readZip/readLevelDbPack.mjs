import { attachEmbeddedDocuments } from '#moduleMigration/readZip/attachEmbeddedDocuments.mjs';
import { openLevelDatabase } from '#moduleMigration/readZip/openLevelDatabase.mjs';

const PRIMARY_SUBLEVELS = new Set(['items', 'actors', 'journal', 'tables', 'folders']);

export async function readLevelDbPack(packPath) {
	const database = await openLevelDatabase(packPath);
	const storedEntries = await database.iterator().all();
	await database.close();

	const primaryDocuments = new Map();
	const embeddedDocuments = [];

	for (const [key, value] of storedEntries) {
		const [, sublevel, documentKey] = key.match(/^!([^!]+)!(.+)$/) ?? [];
		if (!sublevel) continue;

		if (PRIMARY_SUBLEVELS.has(sublevel)) {
			if (!primaryDocuments.has(sublevel)) primaryDocuments.set(sublevel, new Map());
			primaryDocuments.get(sublevel).set(documentKey, value);
		} else {
			embeddedDocuments.push({ sublevel, documentKey, value });
		}
	}

	attachEmbeddedDocuments(primaryDocuments, embeddedDocuments);
	return primaryDocuments;
}
