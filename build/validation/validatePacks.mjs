import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { checkIdsJsonDuplicates } from '#validation/checks/ids/checkIdsJsonDuplicates.mjs';
import { writeFixedDocuments } from '#validation/fix/writeFixedDocuments.mjs';
import { createValidationReport } from '#validation/report/createValidationReport.mjs';
import { printFindingsByPack } from '#validation/report/printFindingsByPack.mjs';
import { printValidationSummary } from '#validation/report/printValidationSummary.mjs';
import { saveOpenIssuesMarkdown } from '#validation/report/saveOpenIssuesMarkdown.mjs';
import { saveValidationReport } from '#validation/report/saveValidationReport.mjs';
import { runChecks } from '#validation/runChecks.mjs';
import { createValidationContext } from '#validation/shared/createValidationContext.mjs';
import { parseValidationArguments } from '#validation/shared/parseValidationArguments.mjs';
import { readPackDocuments } from '#validation/shared/readPackDocuments.mjs';
import { readValidationTargets } from '#validation/targets/readValidationTargets.mjs';

async function validatePacks() {
	const validationArguments = parseValidationArguments(process.argv.slice(2));
	const { selectedPackFiles, externalPacks, externalPackageIds } =
		await readValidationTargets(validationArguments);
	const hasExternalPacks = externalPacks.length > 0;
	const isDryRun = validationArguments.isDryRun || hasExternalPacks;

	const fixMode = isDryRun ? 'dry run, fixes are reported but not written' : 'fixes are written';
	const scope = selectedPackFiles ? 'the given targets' : 'every pack';
	console.log(`[INFO] - Validating ${scope} (${fixMode}).`);
	if (hasExternalPacks && !validationArguments.isDryRun) {
		console.log('[INFO] - Module and outside folders are never written to, so this is a dry run.');
	}

	const { packFolders, documentsByPack, parseFindings } = readPackDocuments();
	const context = await createValidationContext({
		packFolders,
		documentsByPack,
		externalPackageIds,
	});
	const { findings: checkFindings, skippedPacks } = runChecks(packFolders, context, {
		selectedPackFiles,
		externalPacks,
	});
	const selectedParseFindings = parseFindings.filter(
		({ file }) => !selectedPackFiles || selectedPackFiles.has(file),
	);
	const findings = [
		...selectedParseFindings,
		...checkIdsJsonDuplicates(context.idsJson),
		...checkFindings,
	];
	const fixedFiles = writeFixedDocuments(findings, documentsByPack, { isDryRun });

	const report = createValidationReport(findings, { context, skippedPacks, fixedFiles, isDryRun });
	printFindingsByPack(findings, { isDryRun });
	printValidationSummary(report, saveValidationReport(report));
	console.log(`[INFO] - Open issues written to ${saveOpenIssuesMarkdown(findings)}`);

	if (report.summary.errors) process.exitCode = 1;
}

try {
	await validatePacks();
} catch (error) {
	if (!(error instanceof MigrationError)) throw error;
	console.error(`\n[ERROR] - ${error.message}`);
	for (const detail of error.details) console.error(`  ${detail}`);
	process.exitCode = 1;
}
