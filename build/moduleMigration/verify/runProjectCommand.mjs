import { spawnSync } from 'node:child_process';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function runProjectCommand(command, commandArguments) {
	const commandLine = [command, ...commandArguments].join(' ');
	console.log(`\n> ${commandLine}`);
	const result = spawnSync(commandLine, { cwd: projectPaths.root, stdio: 'inherit', shell: true });
	return result.status === 0;
}
