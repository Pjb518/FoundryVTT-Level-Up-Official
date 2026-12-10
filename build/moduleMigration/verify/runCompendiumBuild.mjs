import { runProjectCommand } from '#moduleMigration/verify/runProjectCommand.mjs';

export function runCompendiumBuild() {
	const isBuildSuccessful = runProjectCommand('node', ['./build/buildCompendia.mjs']);
	const isValidationClean = runProjectCommand('node', ['./build/buildCompendia.mjs', '--validate']);
	const isWikiRegenerated = runProjectCommand('npm', ['run', 'generate-wiki']);
	return { isBuildSuccessful, isValidationClean, isWikiRegenerated };
}
