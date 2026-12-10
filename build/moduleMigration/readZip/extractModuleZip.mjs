import fs from 'node:fs';
import path from 'node:path';

import JSZip from 'jszip';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export async function extractModuleZip(zipPath) {
	const extractedPath = path.join(projectPaths.extractedModules, path.parse(zipPath).name);
	fs.rmSync(extractedPath, { recursive: true, force: true });
	fs.mkdirSync(extractedPath, { recursive: true });

	const zip = await JSZip.loadAsync(fs.readFileSync(zipPath));

	for (const entry of Object.values(zip.files)) {
		const isUnsafePath = path.isAbsolute(entry.name) || entry.name.split(/[\\/]/).includes('..');
		if (isUnsafePath) throw new MigrationError(`The zip contains an unsafe path: ${entry.name}`);

		const targetPath = path.join(extractedPath, entry.name);
		if (entry.dir) {
			fs.mkdirSync(targetPath, { recursive: true });
			continue;
		}

		fs.mkdirSync(path.dirname(targetPath), { recursive: true });
		fs.writeFileSync(targetPath, await entry.async('nodebuffer'));
	}

	return extractedPath;
}
