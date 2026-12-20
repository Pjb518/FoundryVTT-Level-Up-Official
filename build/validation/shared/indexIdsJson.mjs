import { collectLeafStrings } from '#validation/shared/collectLeafStrings.mjs';

export function indexIdsJson(idsJson, packFolders) {
	const packFoldersById = new Map();
	for (const [packFolder, idsNode] of Object.entries(idsJson)) {
		for (const id of collectLeafStrings(idsNode)) {
			if (!packFoldersById.has(id)) packFoldersById.set(id, []);
			packFoldersById.get(id).push(packFolder);
		}
	}

	const recordedIdsByPack = new Map(
		packFolders.map((packFolder) => [packFolder, collectLeafStrings(idsJson[packFolder])]),
	);

	return { packFoldersById, recordedIdsByPack };
}
