import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function createMigrationReport(migration) {
	const {
		manifest,
		migrationSettings,
		isDryRun,
		configChanges,
		duplicateDecisions,
		documentChanges,
	} = migration;
	const writtenFiles = documentChanges.preparedDocuments.map(({ placement }) => ({
		file: `packs/${placement.targetRelativePath}`,
		name: placement.moduleDocument.document.name,
		isOverwrite: placement.duplicateDecision === 'overwrite',
	}));

	return {
		generatedAt: new Date().toISOString(),
		isDryRun,
		module: { id: manifest.id, title: manifest.title, version: manifest.version },
		productKey: migrationSettings.productKey,
		createdFiles: writtenFiles
			.filter((entry) => !entry.isOverwrite)
			.map(({ file, name }) => ({ file, name })),
		overwrittenFiles: writtenFiles
			.filter((entry) => entry.isOverwrite)
			.map(({ file, name }) => ({ file, name })),
		duplicateDecisions,
		reassignedIds: documentChanges.reassignedIds,
		rewrittenUuidCount: documentChanges.rewrittenUuidCount,
		otherModuleUuids: documentChanges.otherModuleUuids,
		configEdits: configChanges.results,
		configSkippedByOverride: configChanges.skippedPaths,
		manualConfigChanges: configChanges.manualChanges,
		indexScriptFailures: configChanges.scriptFailures,
		preVersionOneDocuments: migration.preVersionOneDocuments,
		skippedPacks: migration.skippedPacks,
		assetCopies: documentChanges.assetCopies.map(({ assetPath, systemPath }) => ({
			from: assetPath,
			to: systemPath,
		})),
		moduleAssetPathsLeftUnchanged: migrationSettings.shouldIncludeAssets
			? []
			: documentChanges.moduleAssetPaths,
		changedProjectFiles: migration.changedProjectFiles.map((filePath) =>
			toPosixPath(path.relative(projectPaths.root, filePath)),
		),
		build: migration.buildResult ?? null,
		validation: migration.validation ?? null,
	};
}
