import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';
import { resolveTargetPath } from '#validation/targets/resolveTargetPath.mjs';

export function readFileList(fileListPath) {
	const listedFiles = readJsonFile(resolveTargetPath(fileListPath));
	return listedFiles.map((file) => path.resolve(projectPaths.root, file));
}
