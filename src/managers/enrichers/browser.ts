import type {
	EnricherDefinition,
	EnricherText,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';
import type {
	CompendiumBrowserFilters,
	CompendiumBrowserTab,
} from '#view/dialogs/initializers/CompendiumBrowser.svelte.ts';

import {
	type BrowserFilters,
	formatBrowserParameters,
	readParameters,
	type Selection,
	splitParts,
	unescapeValue,
} from './syntax.ts';
import { createEnricherElement } from './utils.ts';

const browser: EnricherDefinition<Record<string, string>> = {
	name: 'browser',
	parse: parseBrowser,

	getText({ label }) {
		return label ?? _loc('A5E.enrichers.browserLabel');
	},

	async render({
		tab,
		label = _loc('A5E.enrichers.browserLabel'),
		search,
		description,
		selections,
	}) {
		const span = createEnricherElement('browser', {
			tab,
			search,
			description,
			selections,
		});

		span.dataset.tooltip = _loc('A5E.enrichers.openBrowser');
		span.innerHTML = `<i class="icon fa-solid fa-book-open"></i>${foundry.utils.escapeHTML(label)}`;

		return span;
	},

	async click(link) {
		const { tab, search, description, selections } = link.dataset;
		if (!tab) return;

		const filters: CompendiumBrowserFilters = {};
		if (search) filters.searchTerm = search;
		if (description === 'true') filters.searchDescription = true;

		if (selections) {
			try {
				filters.selections = JSON.parse(selections);
			} catch {
				ui.notifications?.warn(_loc('A5E.enrichers.invalidSelections'));
				return;
			}
		}

		const { CompendiumBrowser } =
			await import('#view/dialogs/initializers/CompendiumBrowser.svelte.ts');
		CompendiumBrowser.openWithFilters(tab as CompendiumBrowserTab, filters);
	},
};

function formatBrowserEnricher(filters: BrowserFilters & { label: string }): string {
	return `@Browser[${formatBrowserParameters(filters)}]{${filters.label.replaceAll('}', '')}}`;
}

const COMPENDIUM_BROWSER_TABS = [
	'archetype',
	'background',
	'class',
	'culture',
	'destiny',
	'feature',
	'hacking',
	'heritage',
	'interaction',
	'maneuver',
	'npc',
	'monsterFeature',
	'object',
	'spell',
	'vehicle',
] as const;

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/**
 * Reads `tab|search:text|description|filter:value,!excluded|filterMode:and|range:0..5`.
 */
function parseBrowser({ parts, label }: EnricherText): ParseResult<Record<string, string>> {
	const parameters = readParameters(parts, ['description']);
	if ('error' in parameters) return parameters;

	const { first, options, flags } = parameters.args;
	if (!first) return { error: 'No tab provided.' };

	const tab = findIgnoringCase(COMPENDIUM_BROWSER_TABS, first);
	if (!tab) return { error: `Invalid tab: ${first}.` };

	const args: Record<string, string> = { tab };
	const selections: Record<string, Selection> = {};
	let description = flags.includes('description');

	for (const [key, value] of Object.entries(options)) {
		if (key === 'search') args.search = unescapeValue(value);
		else if (key === 'description') description = value.toLowerCase() !== 'false';
		else {
			const error = readFilter(selections, key, value);
			if (error) return { error };
		}
	}

	if (description) args.description = 'true';
	if (Object.keys(selections).length) args.selections = JSON.stringify(selections);
	if (label) args.label = label;

	return { args };
}

function findIgnoringCase<Name extends string>(names: readonly Name[], value: string) {
	return names.find((name) => name.toLowerCase() === value.toLowerCase());
}

/**
 * Adds one filter parameter to the selections, returning an error message if it is invalid.
 */
function readFilter(selections: Record<string, Selection>, key: string, value: string) {
	const [, name, mode] = key.match(/^(.*?)(excludemode|mode)?$/) as RegExpMatchArray;
	const filter = findIgnoringCase(FILTER_KEYS, name);
	if (!filter) return `Unknown filter: ${name}.`;

	selections[filter] ??= {};
	const selection = selections[filter];

	if (mode) {
		if (!['and', 'or'].includes(value.toLowerCase())) return `Invalid filter mode: ${value}.`;
		if (value.toLowerCase() === 'and') {
			selection[mode === 'mode' ? 'inclusiveMode' : 'exclusiveMode'] = true;
		}
	} else if (RANGE_FILTER_KEYS.includes(filter)) {
		const range = value.match(/^(\d+(?:\.\d+)?)\.\.(\d+(?:\.\d+)?)$/);
		if (!range) return `Invalid range: ${value}.`;
		selection.min = Number(range[1]);
		selection.max = Number(range[2]);
	} else {
		for (const item of splitParts(value, ',')) {
			const excluded = item.trim().startsWith('!');
			const text = unescapeValue(excluded ? item.trim().slice(1) : item.trim());
			if (!text) continue;

			const list = excluded ? 'exclusive' : 'inclusive';
			selection[list] = [...(selection[list] ?? []), text];
		}
	}

	return null;
}

const RANGE_FILTER_KEYS = ['cr', 'diceCost', 'exertion'];

// Mirrors the filters in the compendium browser's constructFilters
const FILTER_KEYS = [
	...RANGE_FILTER_KEYS,
	'actionCost',
	'asi',
	'castingTime',
	'class',
	'classes',
	'components',
	'creatureSize',
	'creatureTypes',
	'experienceType',
	'featClasses',
	'featType',
	'featureType',
	'followerType',
	'interactionType',
	'maneuverDegrees',
	'maneuverTraditions',
	'miscellaneous',
	'objectType',
	'primarySpellSchools',
	'rarity',
	'secondarySpellSchools',
	'size',
	'source',
	'spellLevels',
	'spellLists',
	'synergy',
	'terrain',
];

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { browser, COMPENDIUM_BROWSER_TABS, formatBrowserEnricher };
