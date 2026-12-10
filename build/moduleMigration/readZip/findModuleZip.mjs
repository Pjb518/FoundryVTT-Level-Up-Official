import fs from 'node:fs';
import path from 'node:path';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function findModuleZip(requestedZipName) {
	const zipNames = fs
		.readdirSync(projectPaths.moduleImports)
		.filter((fileName) => fileName.toLowerCase().endsWith('.zip'));

	if (requestedZipName) {
		const zipName = zipNames.find((fileName) => fileName === requestedZipName);
		if (!zipName) {
			throw new MigrationError(
				`"${requestedZipName}" is not in ${projectPaths.moduleImports}.`,
				zipNames.map((fileName) => `Found: ${fileName}`),
			);
		}
		return path.join(projectPaths.moduleImports, zipName);
	}

	if (zipNames.length === 0) {
		throw new MigrationError(`No module zip found. Put one in ${projectPaths.moduleImports}.`);
	}

	if (zipNames.length > 1) {
		throw new MigrationError(
			'More than one zip is waiting. Name the one to migrate: npm run migrate-module -- <zip name>',
			zipNames.map((fileName) => `Found: ${fileName}`),
		);
	}

	return path.join(projectPaths.moduleImports, zipNames[0]);
}
