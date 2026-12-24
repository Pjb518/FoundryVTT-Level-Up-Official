import {
	COMPENDIUM_BROWSER_TABS,
	CompendiumBrowser,
	type CompendiumBrowserFilters,
	type CompendiumBrowserTab,
} from '../../view/dialogs/initializers/CompendiumBrowser.svelte.ts';
import type { EnricherDefinition } from '../A5eEnricherManager.ts';
import { parseQuotedArguments } from './syntax.ts';
import { createEnricherElement } from './utils.ts';

const browser: EnricherDefinition<Record<string, string>> = {
	name: 'browser',
	// Allows `]` in the selections JSON
	argsPattern: '.+?',

	parse(argString) {
		const args = parseQuotedArguments(argString);
		const { tab, label, selections } = args;

		if (!tab) return { error: 'No tab provided.' };
		if (!(COMPENDIUM_BROWSER_TABS as readonly string[]).includes(tab))
			return { error: `Invalid tab: ${tab}.` };
		if (!label) return { error: 'No label provided.' };

		if (selections) {
			try {
				const parsed = JSON.parse(selections);
				if (foundry.utils.getType(parsed) !== 'Object')
					return { error: 'Selections must be a JSON object.' };
				args.selections = JSON.stringify(parsed);
			} catch {
				return { error: 'Selections is not valid JSON.' };
			}
		}

		return { args };
	},

	async render({ tab, label, search, description, selections }) {
		const span = createEnricherElement('browser', {
			tab,
			search,
			description: description === 'true' ? 'true' : undefined,
			selections,
		});

		span.dataset.tooltip = 'Open Compendium Browser';
		span.innerHTML = `<i class="icon fa-solid fa-book-open"></i>${foundry.utils.escapeHTML(label)}`;

		return span;
	},

	click(link) {
		const { tab, search, description, selections } = link.dataset;
		if (!tab) return;

		const filters: CompendiumBrowserFilters = {};
		if (search) filters.searchTerm = search;
		if (description === 'true') filters.searchDescription = true;

		if (selections) {
			try {
				filters.selections = JSON.parse(selections);
			} catch {
				ui.notifications?.warn('Compendium browser link has invalid selections.');
				return;
			}
		}

		CompendiumBrowser.openWithFilters(tab as CompendiumBrowserTab, filters);
	},
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { browser };
