import fs from 'node:fs';
import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function planModuleAssetCopies(assetPaths, modulePath, moduleId) {
	const assetCopies = [];
	const problems = [];
	const plannedTargets = new Map();

	for (const assetPath of assetPaths) {
		const pathInsideModule = decodeURIComponent(assetPath.slice(`modules/${moduleId}/`.length));
		const sourcePath = path.join(modulePath, pathInsideModule);
		const fileName = path.basename(pathInsideModule);
		const targetPath = path.join(projectPaths.publicAssets, fileName);

		if (!fs.existsSync(sourcePath)) {
			problems.push(`${assetPath} is not in the zip.`);
			continue;
		}

		const sourceBytes = fs.readFileSync(sourcePath);
		const plannedSource = plannedTargets.get(fileName);
		const isConflictingPlan = plannedSource && !plannedSource.equals(sourceBytes);
		const isConflictingFile =
			fs.existsSync(targetPath) && !fs.readFileSync(targetPath).equals(sourceBytes);
		if (isConflictingPlan || isConflictingFile) {
			problems.push(
				`public/assets/${fileName} already exists with different content (from ${assetPath}).`,
			);
			continue;
		}

		plannedTargets.set(fileName, sourceBytes);
		assetCopies.push({
			assetPath,
			sourcePath,
			targetPath,
			systemPath: `systems/a5e/assets/${fileName}`,
		});
	}

	return { assetCopies, problems };
}
