import path from 'node:path';

import { listSubfolders } from '#moduleMigration/placement/listSubfolders.mjs';
import { toCamelCase } from '#moduleMigration/placement/toCamelCase.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function findArchetypeFolder(classFolder, archetypeName) {
	const archetypeFolder = toCamelCase(archetypeName);
	const existingFolders = listSubfolders(
		path.join(projectPaths.packs, 'classFeatures', classFolder, 'archetypes'),
	);
	return (
		existingFolders.find(
			(folderName) => folderName.toLowerCase() === archetypeFolder.toLowerCase(),
		) ?? archetypeFolder
	);
}
