/** Holds each list page's search, filters and sorting until reload, never on the actor. */
import type { FilterChoices } from '#utils/sheets/lists/listTools.ts';

const views: Record<string, ListView> = {};

/** Makes each view its own state, so a `$derived` may ask for one not made yet. */
function getListView(key: string): ListView {
	if (!views[key]) {
		const view: ListView = $state({ search: '', choices: {}, sort: 'mine' });
		views[key] = view;
	}

	return views[key];
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ListView {
	search: string;
	choices: FilterChoices;
	sort: string;
	/** Holds the choice of the page's quick switch, where it has one. */
	quick?: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getListView, type ListView };
