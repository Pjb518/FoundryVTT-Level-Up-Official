import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';
import { classifyTarget } from '#validation/targets/classifyTarget.mjs';
import { listJsonFiles } from '#validation/targets/listJsonFiles.mjs';
import { readFileList } from '#validation/targets/readFileList.mjs';
import { readJsonFolderPacks } from '#validation/targets/readJsonFolderPacks.mjs';
import { readModulePackDocuments } from '#validation/targets/readModulePackDocuments.mjs';
import { resolveTargetPath } from '#validation/targets/resolveTargetPath.mjs';

function toProjectFile(filePath) {
	return toPosixPath(path.relative(projectPaths.root, filePath));
}

export async function readValidationTargets({ targetPaths, fileListPath }) {
	const hasTargets = targetPaths.length > 0 || Boolean(fileListPath);
	const selectedPackFiles = hasTargets ? new Set() : null;
	const externalPacks = [];
	const externalPackageIds = new Set();

	if (fileListPath) {
		for (const filePath of readFileList(fileListPath))
			selectedPackFiles.add(toProjectFile(filePath));
	}

	for (const targetPath of targetPaths) {
		const absolutePath = resolveTargetPath(targetPath);
		const targetKind = classifyTarget(absolutePath);
		if (targetKind === 'packs') {
			for (const filePath of listJsonFiles(absolutePath))
				selectedPackFiles.add(toProjectFile(filePath));
			continue;
		}
		const { packageIds, packs } =
			targetKind === 'jsonFolder'
				? readJsonFolderPacks(absolutePath)
				: await readModulePackDocuments(absolutePath, targetKind);
		for (const packageId of packageIds) externalPackageIds.add(packageId);
		externalPacks.push(...packs);
	}

	return { selectedPackFiles, externalPacks, externalPackageIds };
}
