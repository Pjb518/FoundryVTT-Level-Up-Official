import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function writePackDocument(targetRelativePath, document) {
	const targetPath = path.join(projectPaths.packs, ...targetRelativePath.split('/'));
	fs.mkdirSync(path.dirname(targetPath), { recursive: true });
	fs.writeFileSync(targetPath, `${JSON.stringify(document, null, '\t')}\n`, { encoding: 'utf-8' });
}
