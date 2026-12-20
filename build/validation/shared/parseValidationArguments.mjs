import { parseArgs } from 'node:util';

export function parseValidationArguments(commandArguments) {
	const { values, positionals } = parseArgs({
		args: commandArguments,
		options: {
			'dry-run': { type: 'boolean', default: false },
			'files-from': { type: 'string' },
		},
		allowPositionals: true,
	});
	return {
		isDryRun: values['dry-run'],
		targetPaths: positionals,
		fileListPath: values['files-from'] ?? null,
	};
}
