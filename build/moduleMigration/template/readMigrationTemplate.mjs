import fs from 'node:fs';
import path from 'node:path';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function readMigrationTemplate(extractedPath, modulePath) {
	const templatePath = [extractedPath, modulePath]
		.map((folder) => path.join(folder, 'migration.json'))
		.find((filePath) => fs.existsSync(filePath));

	if (!templatePath) {
		throw new MigrationError('The zip has no migration.json.', [
			`Copy ${projectPaths.migrationTemplate} into the zip root as migration.json and fill it in.`,
		]);
	}

	const text = fs.readFileSync(templatePath, { encoding: 'utf-8' }).trim();
	if (!text) throw new MigrationError('migration.json is empty.');

	try {
		return JSON.parse(text);
	} catch (error) {
		throw new MigrationError(`migration.json is not valid JSON: ${error.message}`);
	}
}
