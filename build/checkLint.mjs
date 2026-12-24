/**
 * Fail on any lint finding, except promise findings already in the baseline.
 * Runs type-aware oxlint on src/. Pass --update to rewrite the baseline.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const BASELINE = new URL('./lintBaseline.txt', import.meta.url);
const BASELINED_RULES = new Set([
	'typescript(no-floating-promises)',
	'typescript(no-misused-promises)',
]);

const findings = runOxlint();

if (process.argv.includes('--update')) {
	const keys = findings
		.filter(({ code }) => BASELINED_RULES.has(code))
		.map(({ key }) => key)
		.sort();
	writeFileSync(BASELINE, `${keys.join('\n')}\n`);
	console.log(`Lint baseline written with ${keys.length} findings`);
} else {
	compareToBaseline(findings);
}

// -------------------------
// Helpers
// -------------------------

function compareToBaseline(findings) {
	const unbaselined = findings.filter(({ code }) => !BASELINED_RULES.has(code));
	const remaining = countKeys(readFileSync(BASELINE, 'utf8').split('\n').filter(Boolean));
	const exceeded = new Set();

	for (const { key, code } of findings) {
		if (!BASELINED_RULES.has(code)) continue;
		if (remaining.get(key)) remaining.set(key, remaining.get(key) - 1);
		else exceeded.add(key);
	}

	const fixed = [...remaining.values()].reduce((total, count) => total + count, 0);
	if (fixed)
		console.log(`${fixed} baselined lint findings are gone, run node build/checkLint.mjs --update`);

	const failing = [
		...unbaselined,
		// Identical older findings can't be told apart, so list every occurrence
		...findings.filter(({ key, code }) => BASELINED_RULES.has(code) && exceeded.has(key)),
	];
	if (!failing.length) {
		console.log('No new lint findings');
		return;
	}

	console.error('New lint findings:');
	for (const { line } of failing) console.error(line);
	process.exitCode = 1;
}

function countKeys(keys) {
	const counts = new Map();
	for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
	return counts;
}

/** Keys hold file, rule and message, but no line numbers, so they survive edits */
function runOxlint() {
	const { stdout, stderr, error } = spawnSync(
		'npx',
		['oxlint', '--type-aware', '--format=json', '--config=.oxlintrc.json', 'src'],
		{ encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' },
	);

	// oxlint exits non-zero whenever it finds errors, so only unparsable output means it did not run
	let report;
	try {
		report = JSON.parse(stdout);
	} catch {
		throw new Error(`Lint did not run: ${error?.message ?? stderr ?? stdout}`);
	}

	return report.diagnostics.map((d) => {
		const line = `${d.filename}: ${d.code}: ${d.message}`;
		return {
			code: d.code,
			key: line,
			line: `${d.filename}:${d.labels?.[0]?.span?.line ?? '?'} ${d.code} ${d.message}`,
		};
	});
}
