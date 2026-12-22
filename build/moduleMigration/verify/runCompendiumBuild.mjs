import { readValidationFixedFiles } from '#moduleMigration/verify/readValidationFixedFiles.mjs';
import { runProjectCommand } from '#moduleMigration/verify/runProjectCommand.mjs';
import { saveValidationTargets } from '#moduleMigration/verify/saveValidationTargets.mjs';

export function runCompendiumBuild(writtenRelativePaths) {
	const validationTargetsFile = saveValidationTargets(writtenRelativePaths);
	let isBuildSuccessful = runProjectCommand('node', ['./build/buildCompendia.mjs']);
	const isValidationClean = runProjectCommand('npm', [
		'run',
		'validation',
		'--',
		'--files-from',
		validationTargetsFile,
	]);
	if (readValidationFixedFiles().length) {
		isBuildSuccessful = runProjectCommand('node', ['./build/buildCompendia.mjs']);
	}
	const isWikiRegenerated = runProjectCommand('npm', ['run', 'generate-wiki']);
	return { isBuildSuccessful, isValidationClean, isWikiRegenerated };
}
