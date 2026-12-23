import { collectIdsByPath } from '#validation/shared/collectIdsByPath.mjs';

function toIdsJsonPath(file) {
	return file
		.replace(/^packs\//, '')
		.replace(/\.json$/, '')
		.toLowerCase();
}

export function indexPackDocuments(documentsByPack, idsJson) {
	const idsByPath = collectIdsByPath(idsJson);
	const idsByPack = new Map();
	const documentsByIdByPack = new Map();
	const packFolderById = new Map();

	for (const [packFolder, documents] of documentsByPack) {
		const documentsById = new Map();
		for (const { file, doc } of documents) {
			const id = doc?._id || idsByPath.get(toIdsJsonPath(file));
			if (!id) continue;
			documentsById.set(id, doc);
			packFolderById.set(id, packFolder);
		}
		idsByPack.set(packFolder, new Set(documentsById.keys()));
		documentsByIdByPack.set(packFolder, documentsById);
	}

	return { idsByPack, documentsByIdByPack, packFolderById };
}
