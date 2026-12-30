/**
 * Fail only on type errors and Svelte warnings missing from the baselines.
 *
 * Checks .ts with tsc and .svelte with svelte-check (content mapper, TypeScript 7.1+).
 * Pass --update to rewrite the baselines.
 */
import { compareToBaseline, runTool, updateBaseline } from './lib/baseline.mjs';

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

// Keep in step with the codes that onwarn skips in vite.config.ts
const IGNORED_WARNINGS = ['a11y_click_events_have_key_events'];

const update = process.argv.includes('--update');

for (const check of CHECKS) {
	const current = check.run();

	if (update) {
		updateBaseline(check.name, check.baseline, current);
	} else {
		report(check, current);
	}
}

// -------------------------
// Helpers
// -------------------------

function report({ name, baseline }, findings) {
	const { added, gone } = compareToBaseline(baseline, findings);
	if (gone)
		console.log(`${gone} ${name} baseline findings are gone, run npm run type-check:update`);

	if (!added.length) {
		console.log(`No new ${name} findings`);
		return;
	}

	console.error(`New ${name} findings (identical older ones are listed too):`);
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

/** Keeps only .svelte findings: svelte-check also reports .ts files, which tsc already covers */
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

	const findings = [];
	for (const line of output.split(/\r?\n/)) {
		const match = /^\d+ (ERROR|WARNING) "([^"]+\.svelte)" (\d+):(\d+) (.*)$/.exec(line);
		if (!match) continue;

		const [, severity, reportedFile, row, col, text] = match;
		const file = toForwardSlashes(reportedFile);
		if (IGNORED_WARNINGS.some((code) => text.includes(`/e/${code}"`))) continue;

		const message = severity === 'WARNING' ? `warning: ${text}` : text;
		findings.push({
			line: `${file}(${row},${col}): ${message}`,
			key: `${file}: ${relativeToRoot(message)}`,
		});
	}

	return findings;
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
