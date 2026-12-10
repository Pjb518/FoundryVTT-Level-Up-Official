import fs from 'node:fs';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';

export function readValidationFindings(writtenRelativePaths) {
	if (!fs.existsSync(projectPaths.validationReport)) return { summary: null, findings: [] };

	const report = readJsonFile(projectPaths.validationReport);
	const writtenFiles = new Set(writtenRelativePaths.map((relativePath) => `packs/${relativePath}`));
	return {
		summary: report.summary,
		findings: (report.findings ?? []).filter((finding) => writtenFiles.has(finding.file)),
	};
}
