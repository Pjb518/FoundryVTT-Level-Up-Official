import { createDuplicateKey } from '#moduleMigration/duplicates/createDuplicateKey.mjs';

const FOLDER_SCOPED_PACKS = new Set(['classFeatures', 'archetypes']);

export function findDuplicateDocuments(placements, systemIndex) {
	return placements
		.map((placement) => {
			const matches =
				systemIndex.documentsByKey.get(
					createDuplicateKey(placement.packFolder, placement.moduleDocument.document),
				) ?? [];
			if (!FOLDER_SCOPED_PACKS.has(placement.packFolder)) return { placement, matches };

			const plannedFolder = [placement.packFolder, ...placement.directoryParts]
				.join('/')
				.toLowerCase();
			const isInPlannedFolder = (match) => {
				const folderOfMatch = match.relativePath.toLowerCase().split('/').slice(0, -1).join('/');
				return folderOfMatch === plannedFolder;
			};
			return { placement, matches: matches.filter(isInPlannedFolder) };
		})
		.filter((duplicate) => duplicate.matches.length > 0);
}
