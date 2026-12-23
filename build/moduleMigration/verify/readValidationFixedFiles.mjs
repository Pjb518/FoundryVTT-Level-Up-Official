import fs from 'node:fs';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';

export function readValidationFixedFiles() {
	if (!fs.existsSync(projectPaths.validationReport)) return [];
	const report = readJsonFile(projectPaths.validationReport);
	return report.isDryRun ? [] : (report.fixedFiles ?? []);
}
