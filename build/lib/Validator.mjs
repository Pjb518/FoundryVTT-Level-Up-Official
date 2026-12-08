import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

import { globSync } from 'glob';

import slugify from './slugify.mjs';
import descriptionEnrichers from './validators/descriptionEnrichers.mjs';
import documentLocation from './validators/documentLocation.mjs';
import documentSource from './validators/documentSource.mjs';
import featureClasses from './validators/featureClasses.mjs';
import featureType from './validators/featureType.mjs';
import formulas from './validators/formulas.mjs';
import grants from './validators/grants.mjs';

const CHECKS = [
	{ name: 'descriptionEnrichers', run: descriptionEnrichers },
	{ name: 'documentLocation', run: documentLocation },
	{ name: 'documentSource', run: documentSource },
	{ name: 'featureType', run: featureType },
	{ name: 'featureClasses', run: featureClasses },
	{ name: 'grants', run: grants },
	{ name: 'formulas', run: formulas },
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

// Keys of a top-level `const <name> = { key: ..., }` object in a config file.
function readConfigKeys(name, file = 'src/config.ts') {
	const configPath = url.fileURLToPath(new URL(`../../${file}`, import.meta.url));
	const text = fs.readFileSync(configPath, { encoding: 'utf-8' });
	const block = text.match(new RegExp(`const ${name} = \\{([\\s\\S]*?)\\r?\\n\\t?\\};`));
	if (!block) throw new Error(`[ERROR] - Could not find \`const ${name} = {...}\` in ${file}.`);
	return new Set([...block[1].matchAll(/^\s*(\w+):/gm)].map((m) => m[1]));
}
const FEATURE_TYPE_KEYS = readConfigKeys('featureTypes');
const ABILITY_KEYS = readConfigKeys('abilities');
const SKILL_KEYS = readConfigKeys('skills');
const CONFIG_CLASS_KEYS = readConfigKeys('classes', 'src/config/registerClassesConfig.ts');

// Skips the dnd5e- packs, and id findings tied to them (ids filed under a dnd5e- key in ids.json).
const SKIP_DND5E = true;
const SKIP_ACTOR_PACKS = true;
function isDnd5eDir(dir) {
	return dir.startsWith('dnd5e-');
}
const SKIP_RULES = [
	{ flag: 'SKIP_DND5E', enabled: SKIP_DND5E, test: isDnd5eDir },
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

function collectIdEntries(node, prefix = [], out = new Map()) {
	if (typeof node === 'string') out.set(prefix.join('/').toLowerCase(), node);
	else if (node && typeof node === 'object') {
		for (const [k, v] of Object.entries(node)) collectIdEntries(v, [...prefix, k], out);
	}
	return out;
}

// The keys formulas can reference that come from pack data rather than the schema. Read from every
// pack, skipped ones included, since a formula can reference a slug defined anywhere.
//  - resourceSlugs: slug -> where it is defined. A resource grant puts its resource at
//    actor.system.resources.<slug>, read in formulas as @resource.<slug>
//    (src/dataModels/item/Grants/ResourceGrants.ts, src/documents/actor/actor.svelte.ts getRollData).
//  - classSlugs: keys of @classes.<slug>, the slug of each class item (system.slug, or its name
//    slugified), plus the config's class keys lower-cased for classes with no item yet.
function collectRollDataKeys(filesByDir) {
	const resourceSlugs = new Map();
	const classSlugs = new Set([...CONFIG_CLASS_KEYS].map((k) => k.toLowerCase()));

	for (const entries of filesByDir.values()) {
		for (const { file, doc } of entries) {
			for (const [i, item] of [doc, ...(Array.isArray(doc?.items) ? doc.items : [])].entries()) {
				if (item?.type === 'class') classSlugs.add(item.system?.slug || slugify(item.name, { strict: true }));

				for (const [grantId, grant] of Object.entries(item?.system?.grants ?? {})) {
					if (grant?.grantType !== 'resource') continue;
					const slug = grant.config?.slug || slugify(grant.name, { strict: true });
					if (!slug) continue;
					if (!resourceSlugs.has(slug)) resourceSlugs.set(slug, []);
					resourceSlugs.get(slug).push({
						file,
						path: `${i ? `items[${i - 1}].` : ''}system.grants.${grantId}`,
						name: grant.name,
						type: grant.config?.type,
					});
				}
			}
		}
	}

	return { resourceSlugs, classSlugs, abilityKeys: ABILITY_KEYS, skillKeys: SKILL_KEYS };
}

export default class Validator {
	constructor() {
		/** @type {Array<{severity: string, check: string, rule: string, pack: string, file: string, path: string, message: string, snippet: string}>} */
		this.findings = [];
		this.stats = { filesScanned: 0, enrichersChecked: 0, formulasChecked: 0 };
		this.resourceSlugs = new Map();
		/** @type {string[]} */
		this.skippedDirs = [];
		this.suppressed = { SKIP_DND5E: 0 };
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
		this.resourceSlugs = ctx.resourceSlugs;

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

				if (doc?._id && !ctx.idsJsonByDir.get(dir)?.has(doc._id)) {
					const filedUnder = ctx.idsJsonDirsById.get(doc._id) ?? [];
					if (SKIP_DND5E && filedUnder.some(isDnd5eDir)) {
						this.suppressed.SKIP_DND5E += 1;
					} else {
						const where = filedUnder.length
							? ` (it is filed under ${filedUnder.map((d) => `"${d}"`).join(', ')})`
							: '';
						this.#add({
							severity: 'warn',
							check: 'ids',
							rule: 'id-missing-from-ids-json',
							pack: dir,
							file,
							path: '_id',
							message: `Document _id "${doc._id}" is not recorded in ids.json for "${dir}"${where}.`,
							snippet: '',
						});
					}
				}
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

		const idEntries = collectIdEntries(idsJSON);
		const idsJsonDirsById = new Map();
		for (const [key, node] of Object.entries(idsJSON)) {
			for (const id of collectLeafStrings(node)) {
				if (!idsJsonDirsById.has(id)) idsJsonDirsById.set(id, []);
				idsJsonDirsById.get(id).push(key);
			}
		}
		const idsByDir = new Map();
		const idsJsonByDir = new Map();
		const fileIdsByDir = new Map();
		const docsByDir = new Map();
		const dirById = new Map();
		for (const dir of packDirs) {
			idsJsonByDir.set(dir, collectLeafStrings(idsJSON[dir]));

			const fileIds = new Set();
			const docs = new Map();
			for (const { file, doc } of filesByDir.get(dir)) {
				let id = doc?._id;
				if (id) fileIds.add(id);
				else
					id = idEntries.get(
						file
							.replace(/^packs\//, '')
							.replace(/\.json$/, '')
							.toLowerCase(),
					);
				if (!id) continue;
				docs.set(id, doc);
				dirById.set(id, dir);
			}
			idsByDir.set(dir, new Set(docs.keys()));
			fileIdsByDir.set(dir, fileIds);
			docsByDir.set(dir, docs);
		}

		return {
			...collectRollDataKeys(filesByDir),
			filesByDir,
			packsByName,
			dirToPack,
			idsByDir,
			idsJsonByDir,
			idsJsonDirsById,
			fileIdsByDir,
			docsByDir,
			dirById,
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
		for (const [flag, n] of Object.entries(s.suppressed)) {
			if (n) console.log(`[INFO] -   Suppressed:         ${n} id finding(s) (${flag})`);
		}
		console.log(`[INFO] -   Enrichers checked:  ${s.enrichersChecked}`);
		console.log(`[INFO] -   Formulas checked:   ${s.formulasChecked}`);
		console.log(`[INFO] -   Resource slugs:     ${s.resourceSlugs} (listed in the report)`);
		console.log(`[INFO] -   Errors:             ${s.errors}`);
		console.log(`[INFO] -   Warnings:           ${s.warnings}`);
		for (const [rule, c] of Object.entries(s.byRule)) {
			const parts = [c.error && `${c.error} error(s)`, c.warn && `${c.warn} warning(s)`].filter(
				Boolean,
			);
			console.log(`[INFO] -     ${rule.padEnd(30)} ${parts.join(', ')}`);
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
			suppressed: this.suppressed,
			enrichersChecked: this.stats.enrichersChecked,
			formulasChecked: this.stats.formulasChecked,
			resourceSlugs: this.resourceSlugs.size,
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
			resourceSlugs: Object.fromEntries([...this.resourceSlugs].sort(([a], [b]) => a.localeCompare(b))),
		};
		fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, '\t')}\n`, { encoding: 'utf-8' });
	}
}
