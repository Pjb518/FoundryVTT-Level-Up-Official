/** Works out what an interaction's row says about it: what to roll, how long it takes and where it leads. */

/** Lists the keys of a journey activity's results, worst first. */
const JOURNEY_RESULTS = ['criticalFailure', 'failure', 'success', 'criticalSuccess'];

/** Maps the compendium actions that stand for a page of the sheet, by id and by name. */
const PAGE_ACTIONS = [
	{ id: 'LTqX56OBfR8yXOOQ', name: 'Attack', tab: 'inventory' },
	{ id: 'Q5C1re55J27oUyMF', name: 'Cast a Spell', tab: 'spells' },
	{ id: 'W3YiQqFSsgVazjTf', name: 'Use a Basic Maneuver', tab: 'maneuvers' },
	{ id: 'NKC3yUEICuo0uflN', name: 'Use a Combat Maneuver', tab: 'maneuvers' },
] as const;

/** Names the check or save of the first Action that rolls one, or nothing. */
function getCheckText(actions: any[]): string {
	for (const action of actions) {
		const rolls: any[] = Object.values(action.rolls ?? {});

		const save = rolls.find((roll) => roll.type === 'savingThrow' && roll.ability);
		if (save) {
			const ability = getName(CONFIG.A5E.abilityAbbreviations, save.ability);
			return _loc('A5E.maneuversPage.save', { ability });
		}

		if (usesAnyAbility(rolls)) return _loc('A5E.interactionsPage.toolCheck');

		const names = rolls.map(getRollName).filter(Boolean);
		if (names.length) {
			const last = names.pop() as string;
			const list = names.length
				? `${names.join(', ')} ${_loc('A5E.maneuversPage.or')} ${last}`
				: last;

			return _loc('A5E.interactionsPage.check', { value: list });
		}
	}

	return '';
}

/**
 * Lists the different costs of the Actions, such as "Action" or "5 Days".
 *
 * An Action without a unit shows a dash, so it can be told apart from a rule with no Action.
 */
function getActivityCosts(actions: any[]): string[] {
	const costs = actions.map((action) => {
		const { type, cost } = action.activation ?? {};
		if (!type || type === 'none') return '–';

		const types = CONFIG.A5E.abilityActivationTypes as Record<string, string>;
		if (['action', 'bonusAction', 'reaction', 'special'].includes(type)) return _loc(types[type]);

		const plurals = CONFIG.A5E.abilityActivationTypesPlural as Record<string, string>;
		return `${cost ?? 1} ${_loc((cost > 1 ? plurals[type] : types[type]) ?? type)}`;
	});

	return [...new Set(costs)];
}

/** Gets the tab an interaction stands for, such as Spells for Cast a Spell. */
function getGoToTab(item: any): (typeof PAGE_ACTIONS)[number]['tab'] | null {
	if (item.type !== 'interaction' || item.system.interactionType !== 'basicAction') return null;

	const source: string = item._stats?.compendiumSource ?? '';
	const match = PAGE_ACTIONS.find((a) => source.endsWith(`.${a.id}`) || item.name === a.name);

	return match?.tab ?? null;
}

/** Lists a journey activity's filled in results, from critical failure to critical success. */
function getJourneyResults(system: any): { key: string; label: string; text: string }[] {
	if (system.interactionType !== 'journey') return [];

	return JOURNEY_RESULTS.map((key) => ({
		key,
		label: _loc(`A5E.interactions.journeyRolls.${key}`),
		text: (system.journeyProperties?.[key] ?? '') as string,
	})).filter((result) => result.text.trim());
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Says whether every ability is on offer, as for Craft and Engineering. */
function usesAnyAbility(rolls: any[]): boolean {
	const abilities = new Set(
		rolls.filter((roll) => roll.type === 'abilityCheck').map((roll) => roll.ability),
	);

	return abilities.size >= Object.keys(CONFIG.A5E.abilities).length;
}

function getRollName(roll: any): string {
	if (roll.type === 'skillCheck') return getName(CONFIG.A5E.skills, roll.skill);
	if (roll.type === 'abilityCheck') return getName(CONFIG.A5E.abilities, roll.ability);
	if (roll.type !== 'toolCheck') return '';

	const tools = Object.assign({}, ...Object.values(CONFIG.A5E.tools));
	return getName(tools, roll.tool);
}

function getName(names: object, key: string): string {
	return key ? _loc((names as Record<string, string>)[key] ?? key) : '';
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getActivityCosts, getCheckText, getGoToTab, getJourneyResults };
