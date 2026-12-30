/**
 * Fail on new sheet code that sits in the wrong folder or reaches across sheets.
 *
 * Components live in src/view/sheets, state in src/stores/sheets and helpers in src/utils/sheets.
 */
import { globSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';

// Skips the old sheets, which are being replaced
const OLD_FOLDERS = ['components', 'pages'];
const ALIASES = { '#view/': 'src/view/', '#utils/': 'src/utils/', '#stores/': 'src/stores/' };
// Holds each sheet's list of tabs, which has to import its pages
const TAB_LISTS = /^src\/view\/sheets\/(?!shared\/)[a-z]+\/get\w+Tabs\.ts$/;
const RUNES = /\$(?:state|derived|effect)\b/;
const COMMENTS = /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|^\s*\/\/.*$/gm;
const IMPORT = /(?:\bfrom\s*|\bimport\s+|\bimport\(\s*)['"]([^'"\n]+)['"]/g;

const files = globSync('src/{view,utils,stores}/sheets/**/*.{ts,js,svelte}')
	.map((file) => file.replaceAll('\\', '/'))
	// Leaves the old sheets and the root components that open them
	.filter((file) => !file.startsWith('src/view/') || isNewComponent(file));

const sheets = new Set(files.map(getViewFolder).filter((folder) => folder && folder !== 'shared'));
const findings = files.flatMap(checkFile);

if (findings.length) {
	console.error('Misplaced sheet code:');
	for (const finding of findings) console.error(finding);
	process.exitCode = 1;
} else {
	console.log('No misplaced sheet code');
}

// -------------------------
// Helpers
// -------------------------

function isNewComponent(file) {
	const folder = getViewFolder(file);
	// Keeps the root's non-components, since only the old root components belong there
	if (!folder) return !file.endsWith('.svelte');
	return !OLD_FOLDERS.includes(folder);
}

function getViewFolder(file) {
	return file.match(/^src\/view\/sheets\/([^/]+)\//)?.[1];
}

/** Names the sheet a file belongs to, where shared code belongs to none */
function getOwner(file) {
	const folder = getViewFolder(file) ?? file.match(/^src\/utils\/sheets\/([^/]+)\//)?.[1];
	return sheets.has(folder) ? folder : undefined;
}

function resolveImport(file, specifier) {
	if (specifier.startsWith('.')) return posix.join(posix.dirname(file), specifier);

	const alias = Object.keys(ALIASES).find((prefix) => specifier.startsWith(prefix));
	return alias ? ALIASES[alias] + specifier.slice(alias.length) : specifier;
}

function checkFile(file) {
	const isHelper = !file.startsWith('src/view/');
	const owner = getOwner(file);
	const found = [];

	if (!isHelper && !file.endsWith('.svelte') && !TAB_LISTS.test(file))
		found.push(`${file} only .svelte files and tab lists go in view/sheets`);

	const code = readFileSync(file, 'utf8').replace(COMMENTS, '');

	if (file.startsWith('src/utils/') && (file.includes('.svelte.') || RUNES.test(code)))
		found.push(`${file} holds reactive state, which goes in stores/sheets`);

	for (const [, specifier] of code.matchAll(IMPORT)) {
		const target = resolveImport(file, specifier);
		const targetOwner = getOwner(target);

		if (targetOwner && targetOwner !== owner)
			found.push(`${file} imports ${specifier}, which belongs to the ${targetOwner} sheet`);

		if (isHelper && target.startsWith('src/view/sheets/'))
			found.push(`${file} imports ${specifier}, helpers and state don't import components`);
	}

	return found;
}
