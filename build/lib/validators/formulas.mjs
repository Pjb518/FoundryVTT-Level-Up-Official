// ---------------------------------------------------
// Roll data
// ---------------------------------------------------

// Foundry's own pattern for formula data (Roll.replaceFormulaData): "@path" or "@{path}". A hyphen
// or a trailing dot is part of the reference, so "@prof-2" looks up "prof-2", not "prof" minus 2.
const REFERENCE_RE = /@\{([-.\w]+)\}|@([-.\w]+)/g;

const LEAF = true;
const ABILITY = {
	value: LEAF,
	mod: LEAF,
	check: { mod: LEAF },
	save: { mod: LEAF, proficient: LEAF },
};
const SKILL = {
	mod: LEAF,
	passive: LEAF,
	proficient: LEAF,
	deterministicBonus: LEAF,
	bonuses: { passive: LEAF },
};
const DISTANCE = { distance: LEAF };
const CURRENT_MAX = { current: LEAF, max: LEAF };

// The actor's system data (src/dataModels/actor) that formulas can use.
const ATTRIBUTES = {
	ac: { value: LEAF },
	attunement: CURRENT_MAX,
	concentration: { limit: LEAF },
	corruption: LEAF,
	death: { success: LEAF, failure: LEAF },
	exertion: CURRENT_MAX,
	fatigue: LEAF,
	favorPoints: CURRENT_MAX,
	hp: { value: LEAF, baseMax: LEAF, temp: LEAF, bonus: LEAF, max: LEAF },
	inebriated: LEAF,
	keyKnowledge: LEAF,
	maneuverDC: LEAF,
	movement: { burrow: DISTANCE, climb: DISTANCE, fly: DISTANCE, swim: DISTANCE, walk: DISTANCE },
	prof: LEAF,
	projectTime: LEAF,
	religiousFavors: LEAF,
	senses: {
		blindsight: DISTANCE,
		darkvision: DISTANCE,
		tremorsense: DISTANCE,
		truesight: DISTANCE,
	},
	spellDC: LEAF,
	strife: LEAF,
};
const DETAILS = { level: LEAF, prestige: LEAF, xp: LEAF };

// @item: the item's own system data (actor.getRollData(item)).
const ITEM = { uses: { value: LEAF, max: LEAF }, level: LEAF, quantity: LEAF };
const CLASS = { level: LEAF, hitDiceSize: LEAF, hitDiceUsed: LEAF };
const RESOURCE_FIELDS = { value: LEAF, max: LEAF };

let staticSpec;
function specFor(ctx) {
	if (staticSpec) return staticSpec;
	const byKey = (keys, value) => Object.fromEntries([...keys].map((k) => [k, value]));
	staticSpec = {
		prof: LEAF,
		level: LEAF,
		maneuverDC: LEAF,
		spellDC: LEAF,
		finesse: { mod: LEAF },
		spell: { mod: LEAF },
		spellcasting: { mod: LEAF },
		abilities: byKey(ctx.abilityKeys, ABILITY),
		...byKey(ctx.abilityKeys, ABILITY),
		skills: byKey(ctx.skillKeys, SKILL),
		...byKey(ctx.skillKeys, SKILL),
		attributes: ATTRIBUTES,
		details: DETAILS,
	};
	return staticSpec;
}

//Resolves a reference against the roll data. Returns null when it resolves to a value, else the reason it doesn't.
function resolve(ref, ctx, opts, nested = false) {
	const parts = ref.split('.');
	if (parts.some((p) => p === '')) return 'it has an empty part (a doubled or trailing ".")';

	const [head, ...rest] = parts;
	const tail = rest.join('.');

	if (head === 'original') {
		if (!opts.allowOriginal)
			return '@original only works in ability, movement, senses and skill bonus grants';
		return rest.length ? '@original is a number and has no properties' : null;
	}
	if (head === 'target' && !nested) {
		if (!rest.length) return '@target is an actor, not a value';
		return resolve(tail, ctx, { ...opts, allowOriginal: false }, true);
	}
	if (head === 'item' && !nested) return walk(ITEM, rest, 'item');
	if (head === 'resource') {
		if (rest.length !== 1) return '@resource.<slug> takes exactly one slug';
		if (!ctx.resourceSlugs.has(rest[0])) return `no resource grant creates the slug "${rest[0]}"`;
		return null;
	}
	if (head === 'resources') {
		if (!rest.length || !ctx.resourceSlugs.has(rest[0])) {
			return rest[0]
				? `no resource grant creates the slug "${rest[0]}"`
				: '@resources is an object';
		}
		if (rest.length === 1)
			return `@resources.${rest[0]} is the whole resource object, not its value`;
		return walk(RESOURCE_FIELDS, rest.slice(1), `resources.${rest[0]}`);
	}
	if (head === 'classes') {
		if (!rest.length) return '@classes is an object';
		if (!ctx.classSlugs.has(rest[0])) return `"${rest[0]}" is not a class slug`;
		return walk(CLASS, rest.slice(1), `classes.${rest[0]}`);
	}
	return walk(specFor(ctx), parts, '');
}

function walk(spec, parts, prefix) {
	let node = spec;
	let at = prefix;
	for (const part of parts) {
		if (node === LEAF) return `"${at}" is a value and has no "${part}"`;
		if (!Object.hasOwn(node, part))
			return at ? `"${at}" has no "${part}"` : `"${part}" is not in the roll data`;
		node = node[part];
		at = at ? `${at}.${part}` : part;
	}
	if (node !== LEAF) return `"${at}" is an object, not a value`;
	return null;
}

function hintFor(ref, ctx, opts) {
	const ok = (r) => resolve(r, ctx, opts) === null;
	const minus = ref.match(/^(.+?)-(\d+)$/);
	if (minus && ok(minus[1]))
		return `Foundry reads the "-${minus[2]}" as part of the name; write "@${minus[1]} - ${minus[2]}".`;
	if (ref.endsWith('.') && ok(ref.replace(/\.+$/, '')))
		return `Drop the trailing ".": "@${ref.replace(/\.+$/, '')}".`;
	if (ref.startsWith('system.') && ok(ref.slice(7)))
		return `Roll data has no "system." prefix: "@${ref.slice(7)}".`;
	if (ref.startsWith('resources.') && ok(`resource.${ref.split('.')[1]}`)) {
		return `Use "@resource.${ref.split('.')[1]}".`;
	}
	if (ok(`attributes.${ref}`)) return `Did you mean "@attributes.${ref}"?`;
	if (ref !== ref.toLowerCase() && ok(ref.toLowerCase()))
		return `References are case-sensitive: "@${ref.toLowerCase()}".`;
	const slug =
		ref.match(/^(?:resource|classResources)\.(.+)$/)?.[1] ?? (ref.includes('.') ? null : ref);
	if (slug && !ref.startsWith('resource.') && ctx.resourceSlugs.has(slug))
		return `Did you mean "@resource.${slug}"?`;
	if (ref.startsWith('resource.')) {
		const close = closestSlug(ref.slice(9), ctx.resourceSlugs);
		if (close) return `Did you mean "@resource.${close}"?`;
	}
	return '';
}

function closestSlug(slug, slugs) {
	const squash = (s) => s.replace(/[^a-z0-9]/gi, '').toLowerCase();
	const target = squash(slug);
	for (const s of slugs.keys()) if (squash(s) === target) return s;
	return null;
}

// ---------------------------------------------------
// Syntax
// ---------------------------------------------------

// Foundry die modifiers (Die.MODIFIERS, FateDie, Coin).
const DIE_MODIFIERS = new Set([
	'r',
	'rr',
	'x',
	'xo',
	'k',
	'kh',
	'kl',
	'd',
	'dh',
	'dl',
	'min',
	'max',
	'even',
	'odd',
	'cs',
	'cf',
	'df',
	'sf',
	'ms',
	'c',
]);

// Roll formulas may call any Math function, plus the ones Foundry adds to Math.
const MATH_FUNCTIONS = new Set([
	...Object.getOwnPropertyNames(Math).filter((k) => typeof Math[k] === 'function'),
	'clamp',
	'clamped',
	'roundDecimals',
	'roundFast',
	'normalizeDegrees',
	'normalizeRadians',
	'toDegrees',
	'toRadians',
]);

class FormulaError extends Error {}

// Parses a formula with its references already replaced by numbers.
function parseFormula(text) {
	let i = 0;
	const ws = () => {
		while (i < text.length && /\s/.test(text[i])) i += 1;
	};
	const peek = () => {
		ws();
		return text[i];
	};
	const fail = (message) => {
		throw new FormulaError(message);
	};
	const near = () => (i >= text.length ? 'the end' : `"${text.slice(i, i + 10)}"`);

	function number() {
		const m = text.slice(i).match(/^\d+(\.\d+)?|^\.\d+/);
		if (!m) return false;
		i += m[0].length;
		return true;
	}

	function modifiers() {
		for (;;) {
			const m = text.slice(i).match(/^([a-z]+)(?:[<>=]{1,2})?(\d+)?/i);
			if (!m) return;
			if (!DIE_MODIFIERS.has(m[1].toLowerCase()))
				fail(`unknown die modifier "${m[1]}" near ${near()}`);
			i += m[0].length;
		}
	}

	function dieFaces() {
		i += 1;
		if (number()) return modifiers();
		if (/[%fc]/i.test(text[i] ?? '')) {
			i += 1;
			return modifiers();
		}
		if (text[i] === '(') {
			i += 1;
			expression();
			if (peek() !== ')') fail(`missing ")" near ${near()}`);
			i += 1;
			return modifiers();
		}
		fail(`a die needs a number of faces near ${near()}`);
	}

	const startsDie = () => /^d(\d|%|[fc](?![a-z])|\()/i.test(text.slice(i));

	function flavor() {
		if (peek() !== '[') return;
		const end = text.indexOf(']', i);
		if (end === -1) fail('unclosed "[" flavor text');
		i = end + 1;
	}

	function primary() {
		const c = peek();
		if (c === undefined) fail('it ends where a value is expected');
		if (/[\d.]/.test(c)) {
			if (!number()) fail(`unexpected "${c}"`);
			if (startsDie()) dieFaces();
			return;
		}
		if (startsDie()) return dieFaces();
		if (c === '(') {
			i += 1;
			expression();
			if (peek() !== ')') fail(`missing ")" near ${near()}`);
			i += 1;
			if (startsDie()) dieFaces();
			return;
		}
		if (c === '{') {
			i += 1;
			expression();
			while (peek() === ',') {
				i += 1;
				expression();
			}
			if (peek() !== '}') fail(`missing "}" near ${near()}`);
			i += 1;
			return modifiers();
		}
		const word = text.slice(i).match(/^[a-z_]\w*/i)?.[0];
		if (word) {
			i += word.length;
			if (!MATH_FUNCTIONS.has(word) || text[i] !== '(')
				fail(`"${word}" is not a number, die or function`);
			i += 1;
			if (peek() !== ')') {
				expression();
				while (peek() === ',') {
					i += 1;
					expression();
				}
			}
			if (peek() !== ')') fail(`missing ")" after ${word}( near ${near()}`);
			i += 1;
			if (startsDie()) {
				fail(
					`a function can't set the number of dice; wrap it in parentheses, as in "(${word}(...))d6"`,
				);
			}
			return;
		}
		fail(`unexpected "${c}"`);
	}

	function unary() {
		while (peek() === '+' || peek() === '-') i += 1;
		primary();
		flavor();
	}

	function expression() {
		unary();
		for (;;) {
			ws();
			const op = text.slice(i).match(/^(\*\*|[-+*/%])/)?.[0];
			if (!op) return;
			i += op.length;
			unary();
		}
	}

	expression();
	ws();
	if (i < text.length) {
		if (text[i] === ')') fail('there is an extra ")"');
		fail(`unexpected ${near()}`);
	}
}

// ---------------------------------------------------
// Formula fields
// ---------------------------------------------------

const ORIGINAL_GRANT_TYPES = new Set(['ability', 'movement', 'senses', 'skill']);
const FORMULA_ROLL_TYPES = new Set(['damage', 'healing', 'generic']);

/** Yields { path, value, opts, required } for every formula field in an item's system data. */
function* formulaFields(system, base) {
	if (!system || typeof system !== 'object') return;

	yield { path: `${base}.uses.max`, value: system.uses?.max };
	yield { path: `${base}.uses.recharge.formula`, value: system.uses?.recharge?.formula };

	for (const [actionId, action] of Object.entries(system.actions ?? {})) {
		const a = `${base}.actions.${actionId}`;
		yield { path: `${a}.uses.max`, value: action?.uses?.max };
		yield { path: `${a}.uses.recharge.formula`, value: action?.uses?.recharge?.formula };
		yield {
			path: `${a}.target.scaling.config.value`,
			value: action?.target?.scaling?.config?.value,
		};
		for (const key of ['height', 'width', 'length', 'quantity']) {
			yield {
				path: `${a}.area.scaling.config.${key}`,
				value: action?.area?.scaling?.config?.[key],
			};
		}

		for (const [rollId, roll] of Object.entries(action?.rolls ?? {})) {
			const r = `${a}.rolls.${rollId}`;
			const hasDie = Boolean(roll?.die?.number && roll?.die?.denom);
			const hasCritBonus = typeof roll?.critBonus === 'string' && roll.critBonus.trim() !== '';
			yield {
				path: `${r}.formula`,
				value: roll?.formula,
				required: FORMULA_ROLL_TYPES.has(roll?.type) && !hasDie && !hasCritBonus,
				label: roll?.label || roll?.type,
			};
			yield { path: `${r}.bonus`, value: roll?.bonus };
			yield { path: `${r}.critBonus`, value: roll?.critBonus };
			yield { path: `${r}.scaling.config.value`, value: roll?.scaling?.config?.value };
		}

		for (const [promptId, prompt] of Object.entries(action?.prompts ?? {})) {
			const p = `${a}.prompts.${promptId}`;
			yield { path: `${p}.formula`, value: prompt?.formula };
			yield { path: `${p}.saveDC.bonus`, value: prompt?.saveDC?.bonus };
		}
	}

	for (const [grantId, grant] of Object.entries(system.grants ?? {})) {
		const g = `${base}.grants.${grantId}.config`;
		const opts = { allowOriginal: ORIGINAL_GRANT_TYPES.has(grant?.grantType) };
		yield { path: `${g}.bonus`, value: grant?.config?.bonus, opts };
		if (grant?.grantType === 'resource' && Array.isArray(grant?.config?.reference)) {
			for (const [i, ref] of grant.config.reference.entries()) {
				yield { path: `${g}.reference[${i}].max`, value: ref?.max };
			}
		}
	}
}

// ---------------------------------------------------
// Check
// ---------------------------------------------------

// Documents whose formulas are not checked, keyed by _id.
const FORMULA_EXCEPTIONS = new Map([['5yjrhej5x8vjrfdu', 'Burning Hatred (True Revenant)']]);

export default function formulas(doc, ctx) {
	const findings = [];
	if (ctx.packType !== 'Item' && ctx.packType !== 'Actor') return findings;
	if (FORMULA_EXCEPTIONS.has(doc?._id)) return findings;

	const sources = [{ system: doc?.system, base: 'system' }];
	if (Array.isArray(doc?.items)) {
		doc.items.forEach((item, i) =>
			sources.push({ system: item?.system, base: `items[${i}].system` }),
		);
	}

	for (const { system, base } of sources) {
		for (const { path, value, opts = {}, required, label } of formulaFields(system, base)) {
			if (typeof value === 'number') continue;
			if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
				if (required) {
					findings.push({
						severity: 'error',
						rule: 'formula-empty',
						path,
						message: `The ${label} roll has no formula and no die.`,
						snippet: '',
					});
				}
				continue;
			}
			if (typeof value !== 'string') continue;

			ctx.stats.formulasChecked += 1;
			const add = (rule, message) =>
				findings.push({ severity: 'error', rule, path, message, snippet: value });

			const seen = new Set();
			for (const [, braced, bare] of value.matchAll(REFERENCE_RE)) {
				const ref = braced ?? bare;
				if (seen.has(ref)) continue;
				seen.add(ref);
				const reason = resolve(ref, ctx, opts);
				if (reason === null) continue;
				const hint = hintFor(ref, ctx, opts);
				add(
					'formula-unknown-reference',
					`"@${ref}" doesn't exist: ${reason}.${hint ? ` ${hint}` : ''}`,
				);
			}

			try {
				parseFormula(value.replace(REFERENCE_RE, '1'));
			} catch (err) {
				if (!(err instanceof FormulaError)) throw err;
				add('formula-syntax', `Malformed formula: ${err.message}.`);
			}
		}
	}

	return findings;
}
