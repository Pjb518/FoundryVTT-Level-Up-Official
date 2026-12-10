import path from 'node:path';

import { globSync } from 'glob';

import { createDuplicateKey } from '#moduleMigration/duplicates/createDuplicateKey.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function indexSystemDocuments() {
	const documentsByKey = new Map();
	const existingIds = new Set();
	const existingFiles = new Set();

	const filePaths = globSync(`${toPosixPath(projectPaths.packs)}/**/*.json`);
	for (const filePath of filePaths) {
		const relativePath = toPosixPath(path.relative(projectPaths.packs, filePath));
		if (relativePath === 'ids.json') continue;
		existingFiles.add(relativePath.toLowerCase());

		const packFolder = relativePath.split('/')[0];
		let document;
		try {
			document = readJsonFile(filePath);
		} catch {
			continue;
		}
		if (document?._id) existingIds.add(document._id);
		if (packFolder.startsWith('dnd5e-')) continue;

		const key = createDuplicateKey(packFolder, document);
		if (!documentsByKey.has(key)) documentsByKey.set(key, []);
		documentsByKey.get(key).push({ filePath, relativePath, document });
	}

	return { documentsByKey, existingIds, existingFiles };
}
