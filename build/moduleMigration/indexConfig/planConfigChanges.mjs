import { applyConfigEdits } from '#moduleMigration/indexConfig/applyConfigEdits.mjs';
import { applyConfigPathOverrides } from '#moduleMigration/indexConfig/applyConfigPathOverrides.mjs';
import { createClassConfigEdits } from '#moduleMigration/indexConfig/createClassConfigEdits.mjs';
import { createConfigEdits } from '#moduleMigration/indexConfig/createConfigEdits.mjs';
import { recordIndexConfigChanges } from '#moduleMigration/indexConfig/recordIndexConfigChanges.mjs';

export async function planConfigChanges(
	modulePath,
	manifest,
	moduleDocuments,
	migrationSettings,
	editedFiles,
) {
	const recorded = await recordIndexConfigChanges(modulePath, manifest);
	const { assignments, skippedPaths } = applyConfigPathOverrides(
		recorded.assignments,
		migrationSettings.configPathOverrides,
	);
	const { edits, manualChanges } = createConfigEdits(assignments);
	const results = applyConfigEdits(editedFiles, [
		...edits,
		...createClassConfigEdits(moduleDocuments),
	]);

	return {
		scriptFailures: recorded.failures,
		skippedPaths,
		manualChanges,
		results,
	};
}
