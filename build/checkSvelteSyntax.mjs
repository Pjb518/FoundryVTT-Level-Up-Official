/**
 * Fail on outdated Svelte syntax in the reworked sheets, except uses already in the baseline.
 *
 * Pass --update to rewrite the baseline.
 */
import { globSync, readFileSync } from 'node:fs';

import { compareToBaseline, updateBaseline } from './lib/baseline.mjs';

const BASELINE = new URL('./svelteSyntaxBaseline.txt', import.meta.url);

// Skips the old sheets, which are being replaced
const OLD_FOLDERS = ['components', 'pages'];

const RULES = [
	{ pattern: /\b[gs]etContext\s*[(<]/g, advice: 'use createContext' },
	{ pattern: /(?<=\s)class:[\w-]+/g, advice: 'use an array or object in class' },
	{ pattern: /(?<=\s)use:[\w.]+/g, advice: 'use {@attach}' },
];

const findings = findOutdatedSyntax();

if (process.argv.includes('--update')) {
	updateBaseline('Svelte syntax', BASELINE, findings);
} else {
	report();
}

// -------------------------
// Helpers
// -------------------------

function report() {
	const { added, gone } = compareToBaseline(BASELINE, findings);
	if (gone)
		console.log(
			`${gone} baselined Svelte syntax findings are gone, run node build/checkSvelteSyntax.mjs --update`,
		);

	if (!added.length) {
		console.log('No new outdated Svelte syntax');
		return;
	}

	console.error('New outdated Svelte syntax (identical older uses are listed too):');
	for (const { line } of added) console.error(line);
	process.exitCode = 1;
}

/** Lists each use with a key free of line numbers, so it survives edits */
function findOutdatedSyntax() {
	const files = globSync('src/view/sheets/*/**/*.svelte')
		.map((file) => file.replaceAll('\\', '/'))
		.filter((file) => !OLD_FOLDERS.includes(file.split('/')[3]));

	return files.flatMap((file) => {
		const source = readFileSync(file, 'utf8');

		return RULES.flatMap(({ pattern, advice }) =>
			[...source.matchAll(pattern)].map(({ 0: text, index }) => {
				const row = source.slice(0, index).split('\n').length;
				return { key: `${file}: ${text}`, line: `${file}:${row} ${text} ${advice}` };
			}),
		);
	});
}
