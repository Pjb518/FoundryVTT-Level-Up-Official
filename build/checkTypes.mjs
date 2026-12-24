/**
 * Fail only on type errors missing from the baselines.
 * Checks .ts with tsc and .svelte with svelte-check (content mapper, TypeScript 7.1+).
 * Pass --update to rewrite the baselines.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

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
		const keys = current.map(({ key }) => key).sort();
		writeFileSync(check.baseline, `${keys.join('\n')}\n`);
		console.log(`${check.name} baseline written with ${keys.length} errors`);
	} else {
		compareToBaseline(check, current);
	}
}

// -------------------------
// Helpers
// -------------------------

function compareToBaseline({ name, baseline }, errors) {
	const remaining = countKeys(readFileSync(baseline, 'utf8').split('\n').filter(Boolean));
	const exceeded = new Set();

	for (const { key } of errors) {
		if (remaining.get(key)) remaining.set(key, remaining.get(key) - 1);
		else exceeded.add(key);
	}

	const fixed = [...remaining.values()].reduce((total, count) => total + count, 0);
	if (fixed)
		console.log(`${fixed} ${name} baseline errors are gone, run npm run type-check:update`);

	if (!exceeded.size) {
		console.log(`No new ${name} type errors`);
		return;
	}

	// Identical errors can't be told apart, so list every occurrence
	console.error(`New ${name} type errors (identical older ones are listed too):`);
	for (const { key, line } of errors) if (exceeded.has(key)) console.error(line);
	process.exitCode = 1;
}

function countKeys(keys) {
	const counts = new Map();
	for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
	return counts;
}

function runTypeCheck() {
	const { status, stdout, error } = spawnSync(
		'npx',
		['tsc', '--noEmit', '--pretty', 'false', '--incremental', 'false', '--runExternalCode'],
		{ encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' },
	);

	// tsc also checks .svelte through the content mapper, svelte-check owns those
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
	const { stdout, error } = spawnSync(
		'npx',
		['svelte-check', '--tsconfig', './tsconfig.json', '--output', 'machine'],
		{ encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' },
	);

	// svelte-check exits non-zero whenever it finds errors, so only a missing COMPLETED line means it did not run
	const output = stdout ?? '';
	if (error || !/ COMPLETED /.test(output)) {
		throw new Error(`Svelte check did not run: ${error?.message ?? output}`);
	}

	const errors = [];
	for (const line of output.split(/\r?\n/)) {
		const match = /^\d+ ERROR "([^"]+\.svelte)" (\d+):(\d+) (.*)$/.exec(line);
		if (match) {
			const [, file, row, col, message] = match;
			errors.push({
				line: `${file}(${row},${col}): ${message}`,
				key: `${file}: ${relativeToRoot(message)}`,
			});
		}
	}

	return errors;
}

/** Drop line numbers and the checkout path so keys survive edits and CI */
function toKey(line) {
	return relativeToRoot(line.replace(/\(\d+,\d+\)/, ''));
}

/** Replaces the checkout path with '.', so messages that embed absolute paths match on any checkout */
function relativeToRoot(text) {
	const root = process.cwd().replaceAll('\\', '/');
	return text.replaceAll(root, '.');
}
