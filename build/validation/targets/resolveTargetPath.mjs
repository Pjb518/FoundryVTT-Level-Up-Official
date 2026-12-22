import fs from 'node:fs';
import path from 'node:path';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';

export function resolveTargetPath(targetPath) {
	const invocationFolder = process.env.INIT_CWD ?? process.cwd();
	const absolutePath = path.resolve(invocationFolder, targetPath);
	if (!fs.existsSync(absolutePath)) throw new MigrationError(`"${targetPath}" does not exist.`);
	return absolutePath;
}
