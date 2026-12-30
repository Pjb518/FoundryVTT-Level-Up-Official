import { getTabVisibility } from '#utils/sheets/getTabVisibility.ts';
import { countActiveConditions } from '#utils/view/conditionStates.ts';
import type { Tab } from '#view/navigation/data.ts';
import BonusesPage from '#view/sheets/character/pages/BonusesPage.svelte';
import CorePage from '#view/sheets/character/pages/CorePage.svelte';
import EffectsPage from '#view/sheets/character/pages/EffectsPage.svelte';
import FeaturesPage from '#view/sheets/character/pages/FeaturesPage.svelte';
import HackingPage from '#view/sheets/character/pages/HackingPage.svelte';
import InteractionsPage from '#view/sheets/character/pages/InteractionsPage.svelte';
import InventoryPage from '#view/sheets/character/pages/InventoryPage.svelte';
import ManeuversPage from '#view/sheets/character/pages/ManeuversPage.svelte';
import NotesPage from '#view/sheets/character/pages/NotesPage.svelte';
import SettingsPage from '#view/sheets/character/pages/SettingsPage.svelte';
import SpellsPage from '#view/sheets/character/pages/SpellsPage.svelte';
import FeaturesFooter from '#view/sheets/character/parts/FeaturesFooter.svelte';
import HackingFooter from '#view/sheets/character/parts/HackingFooter.svelte';
import ManeuversFooter from '#view/sheets/character/parts/ManeuversFooter.svelte';
import SpellsFooter from '#view/sheets/character/parts/SpellsFooter.svelte';

/** Lists the new Character sheet's tabs. */
function getCharacterTabs(actor: any): Tab[] {
	const visible = getTabVisibility(actor.reactive);

	return [
		{ name: 'core', label: 'A5E.tabs.core', icon: 'fa-solid fa-home', component: CorePage },
		{
			name: 'inventory',
			label: 'A5E.tabs.inventory',
			icon: 'fa-solid fa-box-open',
			component: InventoryPage,
		},
		{
			name: 'features',
			label: 'A5E.tabs.features',
			icon: 'fa-solid fa-table-list',
			component: FeaturesPage,
			footerComponent:
				actor.type === 'character' && game.settings.get('a5e', 'showFavorPoints')
					? FeaturesFooter
					: undefined,
		},
		{
			name: 'hacking',
			label: 'A5E.tabs.hacking',
			icon: 'fa-solid fa-laptop-code',
			component: HackingPage,
			footerComponent: HackingFooter,
			display: visible.hacking,
		},
		{
			name: 'maneuvers',
			label: 'A5E.tabs.maneuvers',
			icon: 'fa-solid fa-hand-fist',
			component: ManeuversPage,
			footerComponent: ManeuversFooter,
			display: visible.maneuvers,
		},
		{
			name: 'spells',
			label: 'A5E.tabs.spells',
			icon: 'fa-solid fa-wand-sparkles',
			component: SpellsPage,
			footerComponent: SpellsFooter,
			display: visible.spells,
		},
		{
			name: 'interactions',
			label: 'A5E.interactions.tab',
			icon: 'fa-solid fa-star-of-life',
			component: InteractionsPage,
			display: visible.interactions,
		},
		{
			name: 'notes',
			label: 'A5E.tabs.notes',
			icon: 'fa-solid fa-file-lines',
			component: NotesPage,
		},
		{
			name: 'bonuses',
			label: 'A5E.tabs.bonuses',
			icon: 'fa-solid fa-angles-up',
			component: BonusesPage,
			display: visible.bonuses,
		},
		{
			name: 'effects',
			label: 'A5E.tabs.effects',
			icon: 'fa-solid fa-person-rays',
			component: EffectsPage,
			count: countActiveConditions(actor.reactive),
		},
		{
			name: 'settings',
			label: 'A5E.tabs.settings',
			icon: 'fa-solid fa-gear',
			component: SettingsPage,
			display: actor.isOwner && !actor.pack,
		},
	];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getCharacterTabs };
