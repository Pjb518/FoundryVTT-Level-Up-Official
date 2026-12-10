import fs from 'node:fs';
import path from 'node:path';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';

export function findModuleManifest(extractedPath) {
	const candidateFolders = [
		extractedPath,
		...fs
			.readdirSync(extractedPath, { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => path.join(extractedPath, entry.name)),
	];

	const modulePath = candidateFolders.find((folder) =>
		fs.existsSync(path.join(folder, 'module.json')),
	);
	if (!modulePath) throw new MigrationError('The zip has no module.json.');

	return { modulePath, manifest: readJsonFile(path.join(modulePath, 'module.json')) };
}
