import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';
import { formatOpenIssuesMarkdown } from '#validation/report/formatOpenIssuesMarkdown.mjs';

export function saveOpenIssuesMarkdown(findings) {
	fs.mkdirSync(path.dirname(projectPaths.validationOpenIssues), { recursive: true });
	fs.writeFileSync(projectPaths.validationOpenIssues, formatOpenIssuesMarkdown(findings), {
		encoding: 'utf-8',
	});
	return toPosixPath(path.relative(projectPaths.root, projectPaths.validationOpenIssues));
}
