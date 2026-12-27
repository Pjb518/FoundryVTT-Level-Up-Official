/** Holds each list page's search, filters and sorting until reload, never on the actor. */
import type { FilterChoices } from './listTools.ts';

const views: Record<string, ListView> = {};

/** Each view is state of its own, so that a `$derived` may ask for one not made yet. */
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
	/** The choice of the page's quick switch, where it has one. */
	quick?: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getListView, type ListView };
