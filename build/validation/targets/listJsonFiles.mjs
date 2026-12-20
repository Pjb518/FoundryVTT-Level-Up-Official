import fs from 'node:fs';
import path from 'node:path';

import { globSync } from 'glob';

import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function listJsonFiles(targetPath) {
	if (fs.statSync(targetPath).isFile()) return [targetPath];
	return globSync(`${toPosixPath(targetPath)}/**/*.json`)
		.filter((filePath) => path.basename(filePath) !== 'ids.json')
		.sort();
}
