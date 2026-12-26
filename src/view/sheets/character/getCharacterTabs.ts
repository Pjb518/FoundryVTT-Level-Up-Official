import { countActiveConditions } from '#utils/view/conditionStates.ts';
import type { Tab } from '#view/navigation/data.ts';

import ActorFeaturesFooter from '../components/actor/ActorFeaturesFooter.svelte';
import ActorInteractionFooter from '../components/actor/ActorInteractionFooter.svelte';
import ActorInventoryFooter from '../components/actor/ActorInventoryFooter.svelte';
import ActorManeuverFooter from '../components/actor/ActorManueverFooter.svelte';
import ActorSpellsFooter from '../components/actor/ActorSpellsFooter.svelte';
import ActorBonusesPage from '../pages/ActorBonusesPage.svelte';
import ActorCorePage from '../pages/ActorCorePage.svelte';
import ActorFeaturesPage from '../pages/ActorFeaturesPage.svelte';
import ActorHackingPage from '../pages/ActorHackingPage.svelte';
import ActorInteractionsPage from '../pages/ActorInteractionsPage.svelte';
import ActorInventoryPage from '../pages/ActorInventoryPage.svelte';
import ActorManeuversPage from '../pages/ActorManeuversPage.svelte';
import ActorNotesPage from '../pages/ActorNotesPage.svelte';
import ActorSettingsPage from '../pages/ActorSettingsPage.svelte';
import ActorSkillsPage from '../pages/ActorSkillsPage.svelte';
import ActorSpellsPage from '../pages/ActorSpellsPage.svelte';
import EffectsPage from './effects/EffectsPage.svelte';

/** Lists the new Character sheet's tabs, with the old pages until each is rebuilt. */
function getCharacterTabs(actor: any): Tab[] {
	const flags = actor.reactive.flags?.a5e ?? {};

	return [
		{ name: 'core', label: 'A5E.tabs.core', icon: 'fa-solid fa-home', component: ActorCorePage },
		{
			name: 'skills',
			label: 'A5E.tabs.skills',
			icon: 'fa-solid fa-graduation-cap',
			component: ActorSkillsPage,
		},
		{
			name: 'inventory',
			label: 'A5E.tabs.inventory',
			icon: 'fa-solid fa-box-open',
			component: ActorInventoryPage,
			footerComponent: ActorInventoryFooter,
		},
		{
			name: 'features',
			label: 'A5E.tabs.features',
			icon: 'fa-solid fa-table-list',
			component: ActorFeaturesPage,
			footerComponent: ActorFeaturesFooter,
		},
		{
			name: 'hacking',
			label: 'A5E.tabs.hacking',
			icon: 'fa-solid fa-laptop-code',
			component: ActorHackingPage,
			display: flags.showHackingTab ?? false,
		},
		{
			name: 'maneuvers',
			label: 'A5E.tabs.maneuvers',
			icon: 'fa-solid fa-hand-fist',
			component: ActorManeuversPage,
			footerComponent: ActorManeuverFooter,
			display: flags.showManeuverTab,
		},
		{
			name: 'spells',
			label: 'A5E.tabs.spells',
			icon: 'fa-solid fa-wand-sparkles',
			component: ActorSpellsPage,
			footerComponent: ActorSpellsFooter,
			display: flags.showSpellTab,
		},
		{
			name: 'interactions',
			label: 'A5E.interactions.tab',
			icon: 'fa-solid fa-star-of-life',
			component: ActorInteractionsPage,
			footerComponent: ActorInteractionFooter,
		},
		{
			name: 'notes',
			label: 'A5E.tabs.notes',
			icon: 'fa-solid fa-file-lines',
			component: ActorNotesPage,
		},
		{
			name: 'bonuses',
			label: 'A5E.tabs.bonuses',
			icon: 'fa-solid fa-angles-up',
			component: ActorBonusesPage,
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
			component: ActorSettingsPage,
			display: actor.isOwner && !actor.pack,
		},
	];
}

export { getCharacterTabs };
