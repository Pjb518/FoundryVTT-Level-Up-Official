import { assignDocumentIds } from '#moduleMigration/transform/assignDocumentIds.mjs';
import { assignTargetFiles } from '#moduleMigration/transform/assignTargetFiles.mjs';
import { createUuidMap } from '#moduleMigration/transform/createUuidMap.mjs';
import { findForeignUuids } from '#moduleMigration/transform/findForeignUuids.mjs';
import { findModuleAssetPaths } from '#moduleMigration/transform/findModuleAssetPaths.mjs';
import { planModuleAssetCopies } from '#moduleMigration/transform/planModuleAssetCopies.mjs';
import { prepareDocumentForPack } from '#moduleMigration/transform/prepareDocumentForPack.mjs';
import { rewriteAssetPaths } from '#moduleMigration/transform/rewriteAssetPaths.mjs';
import { rewriteModuleUuids } from '#moduleMigration/transform/rewriteModuleUuids.mjs';

export function transformDocuments(placements, systemIndex, systemPacks, migration) {
	const { manifest, modulePath, migrationSettings } = migration;

	assignTargetFiles(placements, systemIndex);
	const reassignedIds = assignDocumentIds(placements, systemIndex);
	const uuidMap = createUuidMap(placements, systemPacks);

	const preparedDocuments = placements
		.filter((placement) => !placement.isSkipped)
		.map((placement) => ({
			placement,
			document: prepareDocumentForPack(placement, migrationSettings.productKey),
		}));

	let rewrittenUuidCount = 0;
	for (const { document } of preparedDocuments) {
		rewrittenUuidCount += rewriteModuleUuids(document, uuidMap, manifest.id);
	}

	const moduleAssetPaths = findModuleAssetPaths(
		preparedDocuments.map(({ document }) => document),
		manifest.id,
	);
	const { assetCopies, problems: assetProblems } = migrationSettings.shouldIncludeAssets
		? planModuleAssetCopies(moduleAssetPaths, modulePath, manifest.id)
		: { assetCopies: [], problems: [] };
	for (const { document } of preparedDocuments) rewriteAssetPaths(document, assetCopies);

	const unresolvedModuleUuids = [];
	const otherModuleUuids = [];
	for (const { placement, document } of preparedDocuments) {
		const foreignUuids = findForeignUuids(document, manifest.id);
		const file = `packs/${placement.targetRelativePath}`;
		for (const uuid of foreignUuids.unresolvedModuleUuids)
			unresolvedModuleUuids.push({ file, uuid });
		for (const uuid of foreignUuids.otherModuleUuids) otherModuleUuids.push({ file, uuid });
	}

	return {
		preparedDocuments,
		reassignedIds,
		rewrittenUuidCount,
		unresolvedModuleUuids,
		otherModuleUuids,
		moduleAssetPaths,
		assetCopies,
		assetProblems,
	};
}
