import fs from 'node:fs';
import path from 'node:path';

import { applySystemMigrations } from '#moduleMigration/readZip/applySystemMigrations.mjs';
import { extractModuleZip } from '#moduleMigration/readZip/extractModuleZip.mjs';
import { findModuleManifest } from '#moduleMigration/readZip/findModuleManifest.mjs';
import { readModulePacks } from '#moduleMigration/readZip/readModulePacks.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

function createWorkingFolder(moduleId) {
	const workingFolder = path.join(projectPaths.extractedModules, moduleId);
	fs.mkdirSync(workingFolder, { recursive: true });
	return workingFolder;
}

export async function readModulePackDocuments(targetPath, targetKind) {
	const sourceFolder = targetKind === 'moduleZip' ? await extractModuleZip(targetPath) : targetPath;
	const { modulePath, manifest } = findModuleManifest(sourceFolder);
	const { moduleDocuments } = await readModulePacks(modulePath, manifest);
	const workingFolder =
		targetKind === 'moduleZip' ? sourceFolder : createWorkingFolder(manifest.id);
	applySystemMigrations(moduleDocuments, workingFolder);

	const packsByName = new Map();
	for (const { modulePackName, documentType, document } of moduleDocuments) {
		const packName = `${manifest.id}/${modulePackName}`;
		if (!packsByName.has(packName))
			packsByName.set(packName, { packName, packType: documentType, documents: [] });
		packsByName
			.get(packName)
			.documents.push({ file: `${packName}/${document.name}`, doc: document });
	}

	return { packageIds: [manifest.id], packs: [...packsByName.values()] };
}
