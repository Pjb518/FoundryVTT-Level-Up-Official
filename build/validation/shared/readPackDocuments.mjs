import fs from 'node:fs';
import path from 'node:path';

import { globSync } from 'glob';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function readPackDocuments() {
	const packFolders = fs
		.readdirSync(projectPaths.packs, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name)
		.sort();

	const documentsByPack = new Map();
	const parseFindings = [];

	for (const packFolder of packFolders) {
		const packPattern = `${toPosixPath(path.join(projectPaths.packs, packFolder))}/**/*.json`;
		const documentFiles = globSync(packPattern).sort();
		const documents = [];

		for (const filePath of documentFiles) {
			if (path.basename(filePath) === 'ids.json') continue;
			const file = toPosixPath(path.relative(projectPaths.root, filePath));
			try {
				documents.push({ file, filePath, doc: readJsonFile(filePath) });
			} catch (error) {
				parseFindings.push({
					severity: 'error',
					check: 'parse',
					rule: 'json-parse',
					pack: packFolder,
					file,
					path: '',
					message: `Failed to parse JSON: ${error.message}`,
					snippet: '',
				});
			}
		}
		documentsByPack.set(packFolder, documents);
	}

	return { packFolders, documentsByPack, parseFindings };
}
