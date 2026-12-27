import { countActiveConditions } from '#utils/view/conditionStates.ts';
import type { Tab } from '#view/navigation/data.ts';

import CorePage from './CorePage.svelte';
import EffectsPage from './effects/EffectsPage.svelte';
import { getTabVisibility } from './getTabVisibility.ts';
import BonusesPage from './pages/BonusesPage.svelte';
import FeaturesFooter from './pages/FeaturesFooter.svelte';
import FeaturesPage from './pages/FeaturesPage.svelte';
import HackingFooter from './pages/HackingFooter.svelte';
import HackingPage from './pages/HackingPage.svelte';
import InteractionsPage from './pages/InteractionsPage.svelte';
import InventoryPage from './pages/InventoryPage.svelte';
import ManeuversFooter from './pages/ManeuversFooter.svelte';
import ManeuversPage from './pages/ManeuversPage.svelte';
import NotesPage from './pages/NotesPage.svelte';
import SpellsFooter from './pages/SpellsFooter.svelte';
import SpellsPage from './pages/SpellsPage.svelte';
import SettingsPage from './settings/SettingsPage.svelte';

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
			footerComponent: game.settings.get('a5e', 'showFavorPoints') ? FeaturesFooter : undefined,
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
