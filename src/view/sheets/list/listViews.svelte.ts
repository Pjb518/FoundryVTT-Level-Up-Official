/** Holds each list page's search, filters and sorting until reload, never on the actor. */
import type { FilterChoices } from './listTools.ts';

const views: Record<string, ListView> = $state({});

function getListView(key: string): ListView {
	views[key] ??= { search: '', choices: {}, sort: 'mine' };
	return views[key];
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ListView {
	search: string;
	choices: FilterChoices;
	sort: string;
	/** The choice of the page's quick switch, where it has one. */
	quick?: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getListView, type ListView };
