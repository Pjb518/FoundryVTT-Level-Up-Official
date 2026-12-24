/**
 * Shares the baseline handling of the lint and type checks.
 *
 * A finding is `{ key, line }`: the key is stored in the baseline, the line is printed.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

/** Runs an installed tool through npx and collects its output */
function runTool(args) {
	return spawnSync('npx', args, {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024,
		shell: process.platform === 'win32',
	});
}

/** Rewrites a baseline with the sorted keys of the findings */
function writeBaseline(baseline, findings) {
	const keys = findings.map(({ key }) => key).sort();
	writeFileSync(baseline, `${keys.join('\n')}\n`);
}

/** Splits findings into those beyond the baseline, and counts the baselined ones now gone */
function compareToBaseline(baseline, findings) {
	const remaining = countKeys(readFileSync(baseline, 'utf8').split('\n').filter(Boolean));
	const exceeded = new Set();

	for (const { key } of findings) {
		if (remaining.get(key)) remaining.set(key, remaining.get(key) - 1);
		else exceeded.add(key);
	}

	const gone = [...remaining.values()].reduce((total, count) => total + count, 0);

	// Lists every occurrence, since identical older findings can't be told apart
	const added = findings.filter(({ key }) => exceeded.has(key));

	return { added, gone };
}

// -------------------------
// Helpers
// -------------------------

function countKeys(keys) {
	const counts = new Map();
	for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
	return counts;
}

// -------------------------
// Exports
// -------------------------

export { compareToBaseline, runTool, writeBaseline };
