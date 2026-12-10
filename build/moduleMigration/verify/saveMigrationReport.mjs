import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function saveMigrationReport(report) {
	fs.mkdirSync(projectPaths.reports, { recursive: true });
	const reportPath = path.join(projectPaths.reports, `module-migration-${report.module.id}.json`);
	fs.writeFileSync(reportPath, `${JSON.stringify(report, null, '\t')}\n`, { encoding: 'utf-8' });
	return reportPath;
}
