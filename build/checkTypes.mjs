/**
 * Fail only on type errors missing from the baselines.
 *
 * Checks .ts with tsc and .svelte with svelte-check (content mapper, TypeScript 7.1+).
 * Pass --update to rewrite the baselines.
 */
import { compareToBaseline, runTool, writeBaseline } from './lib/baseline.mjs';

const CHECKS = [
	{
		name: 'TypeScript',
		baseline: new URL('./typeErrorBaseline.txt', import.meta.url),
		run: runTypeCheck,
	},
	{
		name: 'Svelte',
		baseline: new URL('./svelteErrorBaseline.txt', import.meta.url),
		run: runSvelteCheck,
	},
];

const update = process.argv.includes('--update');

for (const check of CHECKS) {
	const current = check.run();

	if (update) {
		writeBaseline(check.baseline, current);
		console.log(`${check.name} baseline written with ${current.length} errors`);
	} else {
		report(check, current);
	}
}

// -------------------------
// Helpers
// -------------------------

function report({ name, baseline }, errors) {
	const { added, gone } = compareToBaseline(baseline, errors);
	if (gone) console.log(`${gone} ${name} baseline errors are gone, run npm run type-check:update`);

	if (!added.length) {
		console.log(`No new ${name} type errors`);
		return;
	}

	console.error(`New ${name} type errors (identical older ones are listed too):`);
	for (const { line } of added) console.error(line);
	process.exitCode = 1;
}

function runTypeCheck() {
	const { status, stdout, error } = runTool([
		'tsc',
		'--noEmit',
		'--pretty',
		'false',
		'--incremental',
		'false',
		'--runExternalCode',
	]);

	// Drops .svelte errors, which tsc reports through the content mapper but svelte-check owns
	const errors = (stdout ?? '')
		.split(/\r?\n/)
		.filter((line) => /(^|: )error TS\d+:/.test(line) && !/\.svelte\(\d+,\d+\)/.test(line))
		.map((line) => ({ line, key: toKey(line) }));

	if (error || (status !== 0 && !errors.length)) {
		throw new Error(`Type check did not run: ${error?.message ?? stdout}`);
	}

	return errors;
}

/** Keeps only .svelte errors: svelte-check also reports .ts files, which tsc already covers */
function runSvelteCheck() {
	const { stdout, error } = runTool([
		'svelte-check',
		'--tsconfig',
		'./tsconfig.json',
		'--output',
		'machine',
	]);

	// Treats only a missing COMPLETED line as a failed run, since any type error exits non-zero
	const output = stdout ?? '';
	if (error || !/ COMPLETED /.test(output)) {
		throw new Error(`Svelte check did not run: ${error?.message ?? output}`);
	}

	const errors = [];
	for (const line of output.split(/\r?\n/)) {
		const match = /^\d+ ERROR "([^"]+\.svelte)" (\d+):(\d+) (.*)$/.exec(line);
		if (match) {
			const [, reportedFile, row, col, message] = match;
			const file = toForwardSlashes(reportedFile);
			errors.push({
				line: `${file}(${row},${col}): ${message}`,
				key: `${file}: ${relativeToRoot(message)}`,
			});
		}
	}

	return errors;
}

/** Drops line numbers and the checkout path so keys survive edits and CI */
function toKey(line) {
	return relativeToRoot(line.replace(/\(\d+,\d+\)/, ''));
}

/** Replaces the checkout path with '.' in any letter case, since Windows tools vary the drive letter */
function relativeToRoot(text) {
	const root = RegExp.escape(toForwardSlashes(process.cwd()));
	return text.replace(new RegExp(root, 'gi'), '.');
}

function toForwardSlashes(path) {
	return path.replace(/\\+/g, '/');
}
