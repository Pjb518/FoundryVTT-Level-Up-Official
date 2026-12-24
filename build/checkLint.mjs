/**
 * Fail on any lint finding, except promise findings already in the baseline.
 *
 * Runs type-aware oxlint on src/. Pass --update to rewrite the baseline.
 */
import { compareToBaseline, runTool, writeBaseline } from './lib/baseline.mjs';

const BASELINE = new URL('./lintBaseline.txt', import.meta.url);
const BASELINED_RULES = new Set([
	'typescript(no-floating-promises)',
	'typescript(no-misused-promises)',
]);

const { baselined = [], strict = [] } = Object.groupBy(runOxlint(), ({ code }) =>
	BASELINED_RULES.has(code) ? 'baselined' : 'strict',
);

if (process.argv.includes('--update')) {
	writeBaseline(BASELINE, baselined);
	console.log(`Lint baseline written with ${baselined.length} findings`);
} else {
	report();
}

// -------------------------
// Helpers
// -------------------------

function report() {
	const { added, gone } = compareToBaseline(BASELINE, baselined);
	if (gone)
		console.log(`${gone} baselined lint findings are gone, run node build/checkLint.mjs --update`);

	const failing = [...strict, ...added];
	if (!failing.length) {
		console.log('No new lint findings');
		return;
	}

	console.error('New lint findings:');
	for (const { line } of failing) console.error(line);
	process.exitCode = 1;
}

/** Builds keys from file, rule and message without line numbers, so they survive edits */
function runOxlint() {
	const { stdout, stderr, error } = runTool([
		'oxlint',
		'--type-aware',
		'--format=json',
		'--config=.oxlintrc.json',
		'src',
	]);

	// Treats only unparsable output as a failed run, since any error finding exits non-zero
	let report;
	try {
		report = JSON.parse(stdout);
	} catch {
		throw new Error(`Lint did not run: ${error?.message ?? stderr ?? stdout}`);
	}

	return report.diagnostics.map((d) => {
		return {
			code: d.code,
			key: `${d.filename}: ${d.code}: ${d.message}`,
			line: `${d.filename}:${d.labels?.[0]?.span?.line ?? '?'} ${d.code} ${d.message}`,
		};
	});
}
