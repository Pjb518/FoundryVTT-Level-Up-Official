import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

import { globSync } from 'glob';

import descriptionEnrichers from './validators/descriptionEnrichers.mjs';
import documentSource from './validators/documentSource.mjs';
import featureType from './validators/featureType.mjs';

const CHECKS = [
	{ name: 'descriptionEnrichers', run: descriptionEnrichers },
	{ name: 'documentSource', run: documentSource },
	{ name: 'featureType', run: featureType },
];

let products;
try {
	({ products } = await import('../../src/config/premiumContent/data.ts'));
} catch (err) {
	throw new Error(
		`[ERROR] - Could not load src/config/premiumContent/data.ts (Node 24+ is required): ${err.message}`,
	);
}
const PRODUCT_KEYS = new Set(Object.keys(products));

function readFeatureTypeKeys() {
	const configPath = url.fileURLToPath(new URL('../../src/config.ts', import.meta.url));
	const text = fs.readFileSync(configPath, { encoding: 'utf-8' });
	const block = text.match(/const featureTypes = \{([\s\S]*?)\r?\n\};/);
	if (!block)
		throw new Error('[ERROR] - Could not find `const featureTypes = {...}` in src/config.ts.');
	return new Set([...block[1].matchAll(/^\s*(\w+):/gm)].map((m) => m[1]));
}
const FEATURE_TYPE_KEYS = readFeatureTypeKeys();

const SKIP_DND5E_PACKS = true;
const SKIP_ACTOR_PACKS = true;
const SKIP_RULES = [
	{ flag: 'SKIP_DND5E_PACKS', enabled: SKIP_DND5E_PACKS, test: (dir) => dir.startsWith('dnd5e-') },
	{
		flag: 'SKIP_ACTOR_PACKS',
		enabled: SKIP_ACTOR_PACKS,
		test: (dir) => packTypeOf(dir) === 'Actor',
	},
];
const skipFlagFor = (dir) => SKIP_RULES.find((r) => r.enabled && r.test(dir))?.flag;
const isSkippedDir = (dir) => Boolean(skipFlagFor(dir));

let packTypeByDir;
function packTypeOf(dir) {
	packTypeByDir ??= new Map(
		JSON.parse(fs.readFileSync(SYSTEM_JSON_PATH, { encoding: 'utf-8' })).packs.map((p) => [
			path.basename(p.path).split('.')[0],
			p.type,
		]),
	);
	return packTypeByDir.get(dir);
}

const dirName = url.fileURLToPath(new URL('.', import.meta.url));
const ROOT = path.resolve(dirName, '../..');
const PACKS_PATH = path.join(ROOT, 'packs');
const SYSTEM_JSON_PATH = path.join(ROOT, 'public/system.json');
const IDS_PATH = path.join(PACKS_PATH, 'ids.json');
const REPORT_PATH = path.join(ROOT, 'build/reports/validation-report.json');

const readJSON = (file) => JSON.parse(fs.readFileSync(file, { encoding: 'utf-8' }));
const toPosix = (p) => p.split(path.sep).join('/');

function collectLeafStrings(node, out = new Set()) {
	if (typeof node === 'string') out.add(node);
	else if (node && typeof node === 'object') {
		for (const v of Object.values(node)) collectLeafStrings(v, out);
	}
	return out;
}

export default class Validator {
	constructor() {
		/** @type {Array<{severity: string, check: string, rule: string, pack: string, file: string, path: string, message: string, snippet: string}>} */
		this.findings = [];
		this.stats = { filesScanned: 0, enrichersChecked: 0 };
		/** @type {string[]} */
		this.skippedDirs = [];
	}

	run() {
		console.log('[INFO] - Validating pack data (read-only, packing skipped).');

		const systemJSON = readJSON(SYSTEM_JSON_PATH);
		const idsJSON = readJSON(IDS_PATH);

		const packDirs = fs
			.readdirSync(PACKS_PATH, { withFileTypes: true })
			.filter((d) => d.isDirectory())
			.map((d) => d.name)
			.sort();

		/** @type {Map<string, Array<{file: string, doc: any}>>} */
		const filesByDir = new Map();
		for (const dir of packDirs) {
			const entries = [];
			const files = globSync(`${toPosix(path.join(PACKS_PATH, dir))}/**/*.json`).sort();
			for (const file of files) {
				if (path.basename(file) === 'ids.json') continue;
				const rel = toPosix(path.relative(ROOT, file));
				try {
					entries.push({ file: rel, doc: readJSON(file) });
				} catch (err) {
					this.#add({
						severity: 'error',
						check: 'parse',
						rule: 'json-parse',
						pack: dir,
						file: rel,
						path: '',
						message: `Failed to parse JSON: ${err.message}`,
						snippet: '',
					});
				}
			}
			filesByDir.set(dir, entries);
		}

		const ctx = this.#buildContext(systemJSON, idsJSON, packDirs, filesByDir);

		this.skippedDirs = packDirs.filter(isSkippedDir);

		for (const dir of packDirs) {
			if (isSkippedDir(dir)) continue;

			if (!ctx.dirToPack.has(dir)) {
				this.#add({
					severity: 'error',
					check: 'packs',
					rule: 'pack-not-registered',
					pack: dir,
					file: `packs/${dir}`,
					path: '',
					message: `Pack directory "${dir}" isn't set up in system.json.`,
					snippet: '',
				});
			}

			for (const { file, doc } of filesByDir.get(dir)) {
				this.stats.filesScanned += 1;
				const fileCtx = { ...ctx, packDir: dir, packType: ctx.dirToPack.get(dir)?.type, file };

				for (const check of CHECKS) {
					for (const f of check.run(doc, fileCtx)) {
						this.#add({ ...f, check: check.name, pack: dir, file });
					}
				}
			}
		}

		this.#printReport();
		this.#writeReport();

		return this.errorCount === 0;
	}

	get errorCount() {
		return this.findings.filter((f) => f.severity === 'error').length;
	}

	get warningCount() {
		return this.findings.filter((f) => f.severity === 'warn').length;
	}

	#add(finding) {
		this.findings.push({
			severity: finding.severity,
			check: finding.check,
			rule: finding.rule,
			pack: finding.pack,
			file: finding.file,
			path: finding.path,
			message: finding.message,
			snippet: finding.snippet,
		});
	}

	#buildContext(systemJSON, idsJSON, packDirs, filesByDir) {
		const packsByName = new Map();
		const dirToPack = new Map();
		for (const p of systemJSON.packs ?? []) {
			const dir = path.basename(p.path).split('.')[0];
			const info = { name: p.name, dir, type: p.type };
			packsByName.set(p.name, info);
			dirToPack.set(dir, info);
		}

		const idsByDir = new Map();
		const fileIdsByDir = new Map();
		const docsByDir = new Map();
		for (const dir of packDirs) {
			idsByDir.set(dir, collectLeafStrings(idsJSON[dir]));

			const fileIds = new Set();
			const docs = new Map();
			for (const { doc } of filesByDir.get(dir)) {
				if (doc?._id) {
					fileIds.add(doc._id);
					docs.set(doc._id, doc);
				}
			}
			fileIdsByDir.set(dir, fileIds);
			docsByDir.set(dir, docs);
		}

		return {
			packsByName,
			dirToPack,
			idsByDir,
			fileIdsByDir,
			docsByDir,
			productKeys: PRODUCT_KEYS,
			featureTypeKeys: FEATURE_TYPE_KEYS,
			stats: this.stats,
		};
	}

	#printReport() {
		const byPack = new Map();
		for (const f of this.findings) {
			if (!byPack.has(f.pack)) byPack.set(f.pack, new Map());
			const byFile = byPack.get(f.pack);
			if (!byFile.has(f.file)) byFile.set(f.file, []);
			byFile.get(f.file).push(f);
		}

		for (const pack of [...byPack.keys()].sort()) {
			const byFile = byPack.get(pack);
			const all = [...byFile.values()].flat();
			const e = all.filter((f) => f.severity === 'error').length;
			console.log(`\n[INFO] - ${pack}: ${e} error(s), ${all.length - e} warning(s)`);

			for (const file of [...byFile.keys()].sort()) {
				console.log(`  ${file}`);
				for (const f of byFile.get(file)) {
					const tag = f.severity === 'error' ? '[ERROR]' : '[WARN]';
					const log = f.severity === 'error' ? console.error : console.warn;
					const where = f.path ? ` (${f.path})` : '';
					log(`    ${tag} - ${f.rule}${where}: ${f.message}`);
					if (f.snippet) log(`        ${f.snippet}`);
				}
			}
		}

		const s = this.summary;
		console.log('\n[INFO] - Validation summary');
		console.log(`[INFO] -   Files scanned:      ${s.filesScanned}`);
		if (s.skippedPacks.length) {
			const listed = s.skippedPacks.map((dir) => `${dir} (${skipFlagFor(dir)})`).join(', ');
			console.log(`[INFO] -   Skipped packs:      ${listed}`);
		}
		console.log(`[INFO] -   Enrichers checked:  ${s.enrichersChecked}`);
		console.log(`[INFO] -   Errors:             ${s.errors}`);
		console.log(`[INFO] -   Warnings:           ${s.warnings}`);
		for (const [rule, c] of Object.entries(s.byRule)) {
			const parts = [c.error && `${c.error} error(s)`, c.warn && `${c.warn} warning(s)`].filter(
				Boolean,
			);
			console.log(`[INFO] -     ${rule.padEnd(26)} ${parts.join(', ')}`);
		}
		console.log(`[INFO] - Report written to ${toPosix(path.relative(ROOT, REPORT_PATH))}`);
	}

	get summary() {
		const byRule = {};
		for (const f of this.findings) {
			byRule[f.rule] ??= { error: 0, warn: 0 };
			byRule[f.rule][f.severity] += 1;
		}
		const sorted = Object.fromEntries(
			Object.entries(byRule).sort(([, a], [, b]) => b.error + b.warn - (a.error + a.warn)),
		);
		return {
			filesScanned: this.stats.filesScanned,
			skippedPacks: this.skippedDirs,
			enrichersChecked: this.stats.enrichersChecked,
			errors: this.errorCount,
			warnings: this.warningCount,
			byRule: sorted,
		};
	}

	#writeReport() {
		fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
		const report = {
			generatedAt: new Date().toISOString(),
			summary: this.summary,
			findings: this.findings,
		};
		fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, '\t')}\n`, { encoding: 'utf-8' });
	}
}
