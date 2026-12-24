import path from 'node:path';

import { findFeatureOwners } from '#moduleMigration/placement/findFeatureOwners.mjs';
import { listSubfolders } from '#moduleMigration/placement/listSubfolders.mjs';
import { readSystemPacks } from '#moduleMigration/placement/readSystemPacks.mjs';
import { createModuleUuidResolver } from '#moduleMigration/shared/createModuleUuidResolver.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readClassSlug } from '#moduleMigration/shared/readClassSlug.mjs';

export function createPlacementContext(
	moduleDocuments,
	moduleFolders,
	manifest,
	migrationSettings,
) {
	const itemsOfType = (type) =>
		moduleDocuments.filter(
			({ documentType, document }) => documentType === 'Item' && document.type === type,
		);

	const existingClassFolders = new Set([
		...listSubfolders(path.join(projectPaths.packs, 'classFeatures')),
		...listSubfolders(path.join(projectPaths.packs, 'archetypes')),
	]);

	const resolveModuleUuid = createModuleUuidResolver(moduleDocuments, manifest.id);

	return {
		systemPacks: readSystemPacks(),
		featureOwnersByUuid: findFeatureOwners(moduleDocuments, resolveModuleUuid),
		moduleFolders,
		moduleClassesBySlug: new Map(
			itemsOfType('class').map((entry) => [readClassSlug(entry.document), entry]),
		),
		moduleArchetypes: itemsOfType('archetype'),
		existingClassFolders: [...existingClassFolders],
		resolveModuleUuid,
		classFolderOverrides: migrationSettings.classFolderOverrides,
		placementOverrides: migrationSettings.placementOverrides,
	};
}
