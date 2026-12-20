import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function saveValidationReport(report) {
	fs.mkdirSync(path.dirname(projectPaths.validationReport), { recursive: true });
	const reportJson = `${JSON.stringify(report, null, '\t')}\n`;
	fs.writeFileSync(projectPaths.validationReport, reportJson, { encoding: 'utf-8' });
	return toPosixPath(path.relative(projectPaths.root, projectPaths.validationReport));
}
