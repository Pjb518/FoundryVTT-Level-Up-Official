import { parseArgs } from 'node:util';

export function parseMigrationArguments(commandArguments) {
	const { values, positionals } = parseArgs({
		args: commandArguments,
		options: { 'dry-run': { type: 'boolean', default: false } },
		allowPositionals: true,
	});
	return { zipName: positionals[0] ?? null, isDryRun: values['dry-run'] };
}
