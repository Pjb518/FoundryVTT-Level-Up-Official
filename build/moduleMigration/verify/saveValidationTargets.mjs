import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function saveValidationTargets(writtenRelativePaths) {
	const projectFiles = writtenRelativePaths.map((relativePath) =>
		toPosixPath(`packs/${relativePath}`),
	);
	fs.mkdirSync(projectPaths.reports, { recursive: true });
	fs.writeFileSync(projectPaths.validationTargets, `${JSON.stringify(projectFiles, null, '\t')}\n`);
	return toPosixPath(path.relative(projectPaths.root, projectPaths.validationTargets));
}
