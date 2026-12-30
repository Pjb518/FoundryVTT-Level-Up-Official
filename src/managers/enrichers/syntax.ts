import type { ParseResult } from '#managers/A5eEnricherManager.ts';

/**
 * Reads the `@Name[first|key:value|flag]{label}` form of an enricher.
 *
 * Stays free of Foundry and DOM code, so that pack validation can run it.
 */
function getEnricherPattern(name: string): RegExp {
	const character = String.raw`\\.|[^\[\]\\]`;
	const argString = String.raw`(?:${character}|\[(?:${character})*\])*`;

	return new RegExp(
		String.raw`@${name}\[(?<argString>${argString})\](?:\{(?<label>[^}]*)\})?`,
		'gi',
	);
}

/**
 * Splits at a separator, skipping escaped and bracketed ones.
 */
function splitParts(text: string, separator = '|'): string[] {
	const parts = [''];
	let depth = 0;

	for (let index = 0; index < text.length; index += 1) {
		const character = text[index];

		if (character === separator && depth === 0) {
			parts.push('');
			continue;
		}

		if (character === '[') depth += 1;
		else if (character === ']') depth -= 1;

		parts[parts.length - 1] += character;
		if (character === '\\') parts[parts.length - 1] += text[++index] ?? '';
	}

	return parts;
}

/**
 * Sorts the parts of a link into its first value, `key:value` options and flags.
 *
 * Values keep their escapes, so that lists can still be split.
 * Any key is accepted when `allowedKeys` is left out, for enrichers that check their own.
 */
function readParameters(
	parts: string[],
	allowedFlags: string[] = [],
	allowedKeys?: string[],
): ParseResult<Parameters> {
	const [first = '', ...rest] = parts;
	const options: Record<string, string> = {};
	const flags: string[] = [];

	for (const part of rest) {
		const colon = part.indexOf(':');
		const key = (colon === -1 ? part : part.slice(0, colon)).trim().toLowerCase();

		if (colon !== -1) {
			if (allowedKeys && !allowedKeys.includes(key)) return { error: `Unknown key: ${key}.` };
			options[key] = part.slice(colon + 1).trim();
		} else if (allowedFlags.includes(key)) flags.push(key);
		else if (key) return { error: `Unknown flag: ${part.trim()}.` };
	}

	return { args: { first: unescapeValue(first.trim()), options, flags } };
}

function unescapeValue(value: string): string {
	return value.replace(/\\([\\|[\],!])/g, '$1');
}

/**
 * Resolves a code or English full name, ignoring case and spaces.
 */
function resolveName(value: string, codes: string[], fullNames: Record<string, string> = {}) {
	const key = value.replace(/\s/g, '').toLowerCase();
	const code = Object.hasOwn(fullNames, key) ? fullNames[key] : key;

	return codes.includes(code) ? code : null;
}

const ABILITY_NAMES: Record<string, string> = {
	strength: 'str',
	dexterity: 'dex',
	constitution: 'con',
	intelligence: 'int',
	wisdom: 'wis',
	charisma: 'cha',
};

const SKILL_NAMES: Record<string, string> = {
	acrobatics: 'acr',
	animalhandling: 'ani',
	arcana: 'arc',
	athletics: 'ath',
	culture: 'cul',
	deception: 'dec',
	engineering: 'eng',
	history: 'his',
	insight: 'ins',
	intimidation: 'itm',
	investigation: 'inv',
	medicine: 'med',
	nature: 'nat',
	perception: 'prc',
	performance: 'prf',
	persuasion: 'per',
	religion: 'rel',
	science: 'sci',
	sleightofhand: 'slt',
	stealth: 'ste',
	survival: 'sur',
};

/**
 * Checks the shape of a formula without Foundry, so that pack validation can too.
 */
function isFormula(formula: string): boolean {
	const tokens = formula.match(/@?[\w.<>=!]+|\S/g) ?? [];
	let depth = 0;
	let needsOperand = true;

	for (const [index, token] of tokens.entries()) {
		if (needsOperand) {
			if (token === '(') depth += 1;
			// Skips the name of a function such as `floor(`
			else if (/^[a-z]+$/i.test(token) && tokens[index + 1] === '(') continue;
			else if (OPERAND.test(token)) needsOperand = false;
			else if (token !== '+' && token !== '-') return false;
		} else if (token === ')') {
			depth -= 1;
			if (depth < 0) return false;
		} else if (/^[+\-*/%]$/.test(token) || (token === ',' && depth > 0)) {
			needsOperand = true;
		}
		// Allows dice after parentheses, as in `(@prof)d6`
		else if (!(tokens[index - 1] === ')' && /^d\d/.test(token))) return false;
	}

	return depth === 0 && !needsOperand;
}

/**
 * Collects the roll options shared by checks and saves.
 */
function readRollArguments({ options, flags }: Parameters): ParseResult<Record<string, string>> {
	const args: Record<string, string> = {};

	for (const key of ROLL_OPTIONS) {
		if (options[key]) args[key] = unescapeValue(options[key]);
	}
	for (const flag of flags) args[flag] = 'true';

	if (args.dc) {
		if (/^(spell|maneuver)$/i.test(args.dc)) args.dc = args.dc.toLowerCase();
		else if (!isFormula(args.dc)) return { error: `Invalid DC: ${args.dc}.` };
	}

	if (args.showdc) {
		args.showdc = args.showdc.toLowerCase();
		if (!['all', 'gm'].includes(args.showdc)) return { error: `Invalid showDC: ${args.showdc}.` };
	}

	return { args };
}

const ROLL_FLAGS = ['skiprolldialog'];

const ROLL_OPTIONS = [
	'dc',
	'showdc',
	'expertisedice',
	'rollmode',
	'situationalmods',
	'skiprolldialog',
	'visibilitymode',
];

/**
 * Matches the `[[/name key=value]]` form, which only some enrichers ever had.
 */
function getOldEnricherPattern(name: string): RegExp | null {
	if (!(name in translators)) return null;

	// Allows `]` in the browser selections JSON
	const argsPattern = name === 'browser' ? '.+?' : '[^\\]]+';

	return new RegExp(`\\[\\[\\/${name}(?<argString> ${argsPattern})?]]`, 'gi');
}

/**
 * Translates the arguments of an old link into the new form.
 */
function translateOldEnricher(name: string, argString: string): TranslatedEnricher {
	if (name === 'ref') return { argString: argString.trim() };

	const { label, ...args } = readOldArguments(argString);

	return { argString: translators[name](args), label };
}

/**
 * Writes the browser's current filters as the parameters of a link.
 */
function formatBrowserParameters({
	tab = '',
	search,
	searchDescription,
	selections = {},
}: BrowserFilters): string {
	const parts = [escapeValue(tab)];

	if (search) parts.push(`search:${escapeValue(search)}`);
	if (search && searchDescription) parts.push('description');

	for (const [key, selection] of Object.entries(selections)) {
		if (!selection) continue;
		const { inclusive = [], exclusive = [], inclusiveMode, exclusiveMode, min, max } = selection;

		if (min != null || max != null) parts.push(`${key}:${min ?? ''}..${max ?? ''}`);

		const values = [
			...inclusive.map((value) => escapeValue(String(value))),
			...exclusive.map((value) => `!${escapeValue(String(value))}`),
		];
		if (values.length) parts.push(`${key}:${values.join(',')}`);

		if (inclusive.length && inclusiveMode) parts.push(`${key}Mode:and`);
		if (exclusive.length && exclusiveMode) parts.push(`${key}ExcludeMode:and`);
	}

	return parts.join('|');
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

function escapeValue(value: string): string {
	return value.replace(/[\\|[\],!]/g, '\\$&');
}

// Matches a roll data path, a number, or dice with their modifiers
const OPERAND = /^(@[\w.]+|\d+(\.\d+)?|\d*d(\d+|[fc])([a-z<>=!][\w<>=!]*)?)$/i;

/**
 * Reads `key=value` arguments, preferring the quote that precedes the next key or the end.
 */
function readOldArguments(argString: string): Record<string, string> {
	const expr = /(\w+)=(?:(["'])(.*?)\2(?=\s*$|\s+\w+=)|(["'])(.*?)\4|(\S+))/g;
	const args: Record<string, string> = {};

	for (const match of argString.matchAll(expr)) {
		args[match[1].toLowerCase()] = match[3] ?? match[5] ?? match[6];
	}

	return args;
}

function join(first = '', options: Record<string, string | undefined> = {}) {
	const parts = Object.entries(options)
		.filter(([, value]) => value !== undefined)
		.map(([key, value]) => `${key}:${escapeValue(value as string)}`);

	return [escapeValue(first), ...parts].join('|');
}

/**
 * Drops keys the new syntax rejects, since old links always ignored them.
 */
function keepRollOptions(options: Record<string, string>) {
	return Object.fromEntries(Object.entries(options).filter(([key]) => ROLL_OPTIONS.includes(key)));
}

const translators: Record<string, (args: Record<string, string>) => string> = {
	check: ({ skill, ability, minroll, ...options }) => {
		const known = keepRollOptions(options);
		return skill ? join(skill, { ability, minroll, ...known }) : join(ability, known);
	},
	save: ({ type, ability, ...options }) => join(type || ability, keepRollOptions(options)),
	condition: ({ id }) => join(id),
	ref: ({ key }) => join(key),
	browser: ({ tab, search, description, selections }) =>
		formatBrowserParameters({
			tab,
			search,
			searchDescription: description === 'true',
			selections: readOldSelections(selections),
		}),
};

/**
 * Parses the selections JSON, passing bad input on as a filter the parser rejects.
 */
function readOldSelections(json?: string): Record<string, any> {
	if (!json) return {};

	try {
		const selections = JSON.parse(json);
		if (selections && typeof selections === 'object' && !Array.isArray(selections))
			return selections;
	} catch {
		// Falls through to the invalid filter
	}

	return { invalidSelections: { inclusive: [json] } };
}

// ----------------------------------------------
// Types
// ----------------------------------------------

interface Parameters {
	first: string;
	options: Record<string, string>;
	flags: string[];
}

interface TranslatedEnricher {
	argString: string;
	label?: string;
}

interface Selection {
	inclusive?: string[];
	exclusive?: string[];
	inclusiveMode?: boolean | number;
	exclusiveMode?: boolean | number;
	min?: number;
	max?: number;
}

interface BrowserFilters {
	tab?: string;
	search?: string;
	searchDescription?: boolean;
	selections?: Record<string, Selection | undefined>;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export type { BrowserFilters, Selection };
export {
	ABILITY_NAMES,
	formatBrowserParameters,
	getEnricherPattern,
	getOldEnricherPattern,
	isFormula,
	ROLL_FLAGS,
	ROLL_OPTIONS,
	readParameters,
	readRollArguments,
	resolveName,
	SKILL_NAMES,
	splitParts,
	translateOldEnricher,
	unescapeValue,
};
