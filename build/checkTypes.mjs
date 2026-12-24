/**
 * Fail only on type errors missing from the baseline.
 * Pass --update to rewrite the baseline.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const BASELINE = new URL('./typeErrorBaseline.txt', import.meta.url);

const current = runTypeCheck();

if (process.argv.includes('--update')) {
	const keys = current.map(({ key }) => key).sort();
	writeFileSync(BASELINE, `${keys.join('\n')}\n`);
	console.log(`Baseline written with ${keys.length} errors`);
} else {
	compareToBaseline(current);
}

// -------------------------
// Helpers
// -------------------------

function compareToBaseline(errors) {
	const remaining = countKeys(readFileSync(BASELINE, 'utf8').split('\n').filter(Boolean));
	const exceeded = new Set();

	for (const { key } of errors) {
		if (remaining.get(key)) remaining.set(key, remaining.get(key) - 1);
		else exceeded.add(key);
	}

	const fixed = [...remaining.values()].reduce((total, count) => total + count, 0);
	if (fixed) console.log(`${fixed} baseline errors are gone, run npm run type-check:update`);

	if (!exceeded.size) {
		console.log('No new type errors');
		return;
	}

	// Identical errors can't be told apart, so list every occurrence
	console.error('New type errors (identical older ones are listed too):');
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
		['tsc', '--noEmit', '--pretty', 'false', '--incremental', 'false'],
		{ encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' },
	);

	const errors = (stdout ?? '')
		.split(/\r?\n/)
		.filter((line) => /(^|: )error TS\d+:/.test(line))
		.map((line) => ({ line, key: toKey(line) }));

	if (error || (status !== 0 && !errors.length)) {
		throw new Error(`Type check did not run: ${error?.message ?? stdout}`);
	}

	return errors;
}

/** Drop line numbers and the checkout path so keys survive edits and CI */
function toKey(line) {
	const root = process.cwd().replaceAll('\\', '/');
	return line.replace(/\(\d+,\d+\)/, '').replaceAll(root, '.');
}
