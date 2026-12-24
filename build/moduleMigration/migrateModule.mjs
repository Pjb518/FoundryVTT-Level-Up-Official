import { indexSystemDocuments } from '#moduleMigration/duplicates/indexSystemDocuments.mjs';
import { resolveDuplicates } from '#moduleMigration/duplicates/resolveDuplicates.mjs';
import { planConfigChanges } from '#moduleMigration/indexConfig/planConfigChanges.mjs';
import { createPlacementContext } from '#moduleMigration/placement/createPlacementContext.mjs';
import { createPlacementPlan } from '#moduleMigration/placement/createPlacementPlan.mjs';
import { applySystemMigrations } from '#moduleMigration/readZip/applySystemMigrations.mjs';
import { extractModuleZip } from '#moduleMigration/readZip/extractModuleZip.mjs';
import { findModuleManifest } from '#moduleMigration/readZip/findModuleManifest.mjs';
import { findModuleZip } from '#moduleMigration/readZip/findModuleZip.mjs';
import { readModulePacks } from '#moduleMigration/readZip/readModulePacks.mjs';
import { createEditedFiles } from '#moduleMigration/shared/createEditedFiles.mjs';
import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { parseMigrationArguments } from '#moduleMigration/shared/parseMigrationArguments.mjs';
import { loadPremiumContentData } from '#moduleMigration/template/loadPremiumContentData.mjs';
import { readMigrationTemplate } from '#moduleMigration/template/readMigrationTemplate.mjs';
import { validateMigrationTemplate } from '#moduleMigration/template/validateMigrationTemplate.mjs';
import { addIdsToIdsJson } from '#moduleMigration/transform/addIdsToIdsJson.mjs';
import { transformDocuments } from '#moduleMigration/transform/transformDocuments.mjs';
import { createMigrationReport } from '#moduleMigration/verify/createMigrationReport.mjs';
import { printMigrationReport } from '#moduleMigration/verify/printMigrationReport.mjs';
import { readValidationFindings } from '#moduleMigration/verify/readValidationFindings.mjs';
import { runCompendiumBuild } from '#moduleMigration/verify/runCompendiumBuild.mjs';
import { saveMigrationReport } from '#moduleMigration/verify/saveMigrationReport.mjs';
import { addProductEntry } from '#moduleMigration/write/addProductEntry.mjs';
import { writeMigratedFiles } from '#moduleMigration/write/writeMigratedFiles.mjs';

async function migrateModule() {
	const { zipName, isDryRun } = parseMigrationArguments(process.argv.slice(2));

	// Read the module
	const zipPath = findModuleZip(zipName);
	const extractedPath = await extractModuleZip(zipPath);
	const { modulePath, manifest } = findModuleManifest(extractedPath);
	const template = readMigrationTemplate(extractedPath, modulePath);
	const migrationSettings = validateMigrationTemplate(
		template,
		manifest,
		await loadPremiumContentData(),
	);
	const { moduleDocuments, moduleFolders, skippedPacks } = await readModulePacks(
		modulePath,
		manifest,
	);
	console.log(`[INFO] - Read ${moduleDocuments.length} documents from ${manifest.id}.`);
	const { preVersionOneDocuments } = applySystemMigrations(moduleDocuments, extractedPath);

	// Plan every change before writing anything
	const editedFiles = createEditedFiles();
	const configChanges = await planConfigChanges(
		modulePath,
		manifest,
		moduleDocuments,
		migrationSettings,
		editedFiles,
	);

	const placementContext = createPlacementContext(
		moduleDocuments,
		moduleFolders,
		manifest,
		migrationSettings,
	);
	const { placements, unplacedDocuments } = createPlacementPlan(moduleDocuments, placementContext);
	if (unplacedDocuments.length) {
		throw new MigrationError(
			'Some documents have no place in the system packs. Add them to placementOverrides in migration.json.',
			unplacedDocuments.map(
				({ moduleUuid, name, reason }) => `${moduleUuid}  (${name}): ${reason}`,
			),
		);
	}

	const systemIndex = indexSystemDocuments();
	const duplicateDecisions = await resolveDuplicates(
		placements,
		systemIndex,
		migrationSettings.duplicateDecisions,
	);
	const documentChanges = transformDocuments(
		placements,
		systemIndex,
		placementContext.systemPacks,
		{
			manifest,
			modulePath,
			migrationSettings,
		},
	);

	if (documentChanges.unresolvedModuleUuids.length) {
		throw new MigrationError(
			'Some links and grants point at module documents that are not being migrated.',
			documentChanges.unresolvedModuleUuids.map(({ file, uuid }) => `${file}: ${uuid}`),
		);
	}
	if (documentChanges.assetProblems.length) {
		throw new MigrationError('Some module images cannot be copied.', documentChanges.assetProblems);
	}

	addIdsToIdsJson(editedFiles, placements);
	addProductEntry(editedFiles, migrationSettings);
	const changedProjectFiles = editedFiles.listChangedFiles();

	// Write, build and verify
	let buildResult = null;
	let validation = null;
	if (!isDryRun) {
		const writtenRelativePaths = documentChanges.preparedDocuments.map(
			({ placement }) => placement.targetRelativePath,
		);
		writeMigratedFiles(documentChanges, editedFiles);
		buildResult = runCompendiumBuild(writtenRelativePaths);
		validation = readValidationFindings(writtenRelativePaths);
	}

	const report = createMigrationReport({
		manifest,
		migrationSettings,
		isDryRun,
		configChanges,
		duplicateDecisions,
		documentChanges,
		changedProjectFiles,
		preVersionOneDocuments,
		skippedPacks,
		buildResult,
		validation,
	});
	printMigrationReport(report, saveMigrationReport(report));

	const hasFailedBuild = buildResult && !Object.values(buildResult).every(Boolean);
	if (hasFailedBuild) process.exitCode = 1;
}

try {
	await migrateModule();
} catch (error) {
	if (!(error instanceof MigrationError)) throw error;
	console.error(`\n[ERROR] - ${error.message}`);
	for (const detail of error.details) console.error(`  ${detail}`);
	process.exitCode = 1;
}
