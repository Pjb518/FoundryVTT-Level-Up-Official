export const LOCATION_RULES = {
	adventuringGear: { type: 'object' },
	archetypes: { type: 'archetype' },
	backgroundFeatures: { type: 'feature', featureTypes: ['background'] },
	backgrounds: { type: 'background' },
	classFeatures: { type: 'feature', featureTypes: ['class', 'knack'] },
	classes: { type: 'class' },
	cultureFeatures: { type: 'feature', featureTypes: ['culture'] },
	cultures: { type: 'culture' },
	destinies: { type: 'destiny' },
	destinyFeatures: { type: 'feature', featureTypes: ['destiny'] },
	driverFeatures: { type: 'feature', featureTypes: ['driverFeature'] },
	feats: { type: 'feature', featureTypes: ['feat'] },
	followerFeatures: { type: 'feature', featureTypes: ['followerFeature'] },
	hackingManeuvers: { type: 'hacking' },
	heritageFeatures: { type: 'feature', featureTypes: ['heritage'] },
	heritages: { type: 'heritage' },
	interactions: { type: 'interaction' },
	maneuvers: { type: 'maneuver' },
	monsterFeatures: {
		type: 'feature',
		featureTypes: ['monster', 'naturalWeapon', 'legendaryAction'],
	},
	paragonGifts: { type: 'feature', featureTypes: ['paragon'] },
	spells: { type: 'spell' },
};

// Documents allowed outside their usual folder, keyed by _id.
const LOCATION_EXCEPTIONS = new Map([
	['04d6ewvbu98ylsxs', "Lancer's Leap Action (Lancer): a maneuver unique to the lancer class"],
]);

// "type" or "feature:<featureType>" -> the folder it belongs in.
const HOME_FOR = new Map();
for (const [dir, rule] of Object.entries(LOCATION_RULES)) {
	if (rule.featureTypes)
		for (const ft of rule.featureTypes) HOME_FOR.set(`${rule.type}:${ft}`, dir);
	else HOME_FOR.set(rule.type, dir);
}

const describe = (type, featureType) =>
	type === 'feature' ? `${featureType || 'untyped'} feature` : type;
const withArticle = (word) => `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`;

export default function documentLocation(doc, ctx) {
	const rule = LOCATION_RULES[ctx.packDir];
	if (!rule || !doc || LOCATION_EXCEPTIONS.has(doc._id)) return [];

	const { type } = doc;
	const featureType = doc.system?.featureType;
	const typeOk = type === rule.type;
	const featureTypeOk =
		!rule.featureTypes || !featureType || rule.featureTypes.includes(featureType);
	if (typeOk && featureTypeOk) return [];

	const home = HOME_FOR.get(type === 'feature' ? `feature:${featureType}` : type);
	const expected = rule.featureTypes
		? `${rule.featureTypes.join('/')} features`
		: `${rule.type} documents`;
	const hint = home ? ` It belongs in "${home}"` : '';
	const fix =
		home && type === 'feature' ? `${hint}, or its featureType is wrong.` : home ? `${hint}.` : '';

	const counterparts = home ? findCounterparts(doc, ctx, home) : [];
	let detail = home ? ` No file with the same name is in "${home}".` : '';
	if (counterparts.length) {
		detail = ` ${counterparts.length === 1 ? 'A file' : `${counterparts.length} files`} with the same name ${counterparts.length === 1 ? 'is' : 'are'} in "${home}": ${counterparts.map((c) => describeCounterpart(doc, c)).join('; ')}.`;
	}

	return [
		{
			severity: 'error',
			rule: 'location-mismatch',
			path: typeOk ? 'system.featureType' : 'type',
			message: `"${doc.name}" is ${withArticle(describe(type, featureType))}, but "${ctx.packDir}" holds ${expected}.${fix}${detail}`,
			snippet: '',
		},
	];
}

// ---------------------------------------------------
// Same-named files in the expected folder
// ---------------------------------------------------

const baseName = (file) =>
	file
		.split('/')
		.pop()
		.replace(/\.json$/, '')
		.toLowerCase();
const normName = (name) =>
	String(name ?? '')
		.trim()
		.toLowerCase();

// Per-folder index of files by file name and by document name, built once per run.
const indexes = new WeakMap();
function indexFor(ctx, dir) {
	let byDir = indexes.get(ctx.filesByDir);
	if (!byDir) indexes.set(ctx.filesByDir, (byDir = new Map()));
	if (!byDir.has(dir)) {
		const byFile = new Map();
		const byName = new Map();
		for (const entry of ctx.filesByDir.get(dir) ?? []) {
			const add = (map, key) => {
				if (!map.has(key)) map.set(key, []);
				map.get(key).push(entry);
			};
			add(byFile, baseName(entry.file));
			add(byName, normName(entry.doc?.name));
		}
		byDir.set(dir, { byFile, byName });
	}
	return byDir.get(dir);
}

// Files in `dir` with the same file name or the same document name as this one.
function findCounterparts(doc, ctx, dir) {
	const { byFile, byName } = indexFor(ctx, dir);
	const found = new Set([
		...(byFile.get(baseName(ctx.file)) ?? []),
		...(byName.get(normName(doc.name)) ?? []),
	]);
	return [...found];
}

// Fields that differ between copies without the content differing.
const IGNORED_KEYS = new Set(['_id', '_stats', 'folder', 'sort', 'ownership']);
const stripped = (d) => JSON.stringify(d, (k, v) => (IGNORED_KEYS.has(k) ? undefined : v));

function describeCounterpart(doc, { file, doc: other }) {
	const sameType =
		other?.type === doc.type &&
		(doc.type !== 'feature' || other?.system?.featureType === doc.system?.featureType);
	let content = 'content differs';
	if (stripped(other) === stripped(doc)) content = 'content identical apart from _id/_stats';
	else if (other?.system?.description === doc.system?.description)
		content = 'same description, other fields differ';
	const kind = withArticle(describe(other?.type, other?.system?.featureType));
	return `${file} (${kind}, _id "${other?._id}", ${sameType ? 'same type' : 'different type'}, ${content})`;
}
