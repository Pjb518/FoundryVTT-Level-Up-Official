/** Turns a list page's search and filters into those of the compendium browser. */
import { getFilterConfig } from '#view/dialogs/compendium-browser/utils/getFilterConfig.ts';
import type {
	CompendiumBrowserFilters,
	CompendiumBrowserTab,
} from '#view/dialogs/initializers/CompendiumBrowser.svelte.ts';

import type { FilterChoices, FilterGroup } from './listTools.ts';

/** Maps each of a page's filter groups to the browser's name for it. */
const GROUP_FILTERS: Record<string, string> = {
	cost: 'actionCost',
	time: 'castingTime',
	rarity: 'rarity',
	tradition: 'maneuverTraditions',
	primary: 'primarySpellSchools',
	secondary: 'secondarySpellSchools',
	component: 'components',
};

/** Maps the page's filters that the browser keeps under another group. */
const OPTION_FILTERS: Record<string, [string, string]> = {
	'other:bulky': ['miscellaneous', 'bulky'],
	'other:needsAttunement': ['miscellaneous', 'requiresAttunement'],
	'other:concentration': ['miscellaneous', 'concentration'],
	'casting:concentration': ['miscellaneous', 'concentration'],
	'casting:ritual': ['miscellaneous', 'ritual'],
	'casting:rare': ['miscellaneous', 'rare'],
};

/**
 * Gets what to open a browser section with, leaving out what it has no filter for.
 *
 * As on the page, a filter no longer on offer counts for nothing and "hide" always wins.
 */
function getBrowserSearch(
	tab: CompendiumBrowserTab,
	{ search, choices, quick }: PageSearch,
	groups: FilterGroup[],
): CompendiumBrowserFilters {
	const offered: Record<string, Record<string, unknown>> = Object.fromEntries(
		getFilterConfig(tab).map(({ filterKey, options }) => [filterKey, options]),
	);
	const selections: Record<string, Selection> = {};

	function select(filterKey: string, value: string, side: 'inclusive' | 'exclusive') {
		if (!offered[filterKey] || !(value in offered[filterKey])) return;

		selections[filterKey] ??= { inclusive: [], exclusive: [], exclusiveMode: 1 };
		selections[filterKey][side].push(value);
	}

	for (const { key } of groups.flatMap((group) => group.options)) {
		if (!choices[key]) continue;

		const [group, value] = key.split(':');
		const [filterKey, option] = OPTION_FILTERS[key] ?? [GROUP_FILTERS[group], value];
		select(filterKey, option, choices[key] === 'show' ? 'inclusive' : 'exclusive');
	}

	// Narrows the filters further by the quick switch.
	if (tab === 'interaction' && quick) select('interactionType', quick, 'inclusive');

	if (tab === 'maneuver' && quick === 'stance') {
		select('miscellaneous', 'stance', 'inclusive');
		selections.miscellaneous.inclusiveMode = 1;
	} else if (tab === 'maneuver' && quick && quick !== 'all') {
		if (selections.actionCost) selections.actionCost.inclusive = [];
		select('actionCost', quick, 'inclusive');
	}

	return { searchTerm: search.trim(), selections };
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface PageSearch {
	search: string;
	choices: FilterChoices;
	quick?: string;
}

interface Selection {
	inclusive: string[];
	exclusive: string[];
	inclusiveMode?: number;
	exclusiveMode: number;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getBrowserSearch };
