import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { isInsideFolder } from '#validation/targets/isInsideFolder.mjs';

function hasModuleManifest(folderPath) {
	if (fs.existsSync(path.join(folderPath, 'module.json'))) return true;
	return fs
		.readdirSync(folderPath, { withFileTypes: true })
		.some(
			(entry) =>
				entry.isDirectory() && fs.existsSync(path.join(folderPath, entry.name, 'module.json')),
		);
}

export function classifyTarget(targetPath) {
	if (isInsideFolder(targetPath, projectPaths.packs)) return 'packs';
	if (targetPath.toLowerCase().endsWith('.zip')) return 'moduleZip';
	if (fs.statSync(targetPath).isDirectory() && hasModuleManifest(targetPath)) return 'moduleFolder';
	return 'jsonFolder';
}
