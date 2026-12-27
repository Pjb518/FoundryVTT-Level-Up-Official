import type { FilterGroup, SortOrder } from '../../list/listTools.ts';
import { getCheckText } from '../../rows/getInteractionDetails.ts';

/** Lists the groups of the page in order. */
const INTERACTION_TYPES = ['basicAction', 'journey', 'downtime', 'other'] as const;

/** Groups the actor's interactions by type, keeping the rules without an Action apart. */
function getInteractionGroups(actor: any): InteractionGroup[] {
	const all = [...actor.items]
		.filter((item: any) => item.type === 'interaction')
		.sort((a: any, b: any) => a.sort - b.sort);

	return INTERACTION_TYPES.map((type) => {
		const items = all.filter((item: any) => getType(item) === type);

		return {
			type,
			interactions: items.filter((item: any) => !isRule(item)),
			rules: items.filter(isRule),
		};
	});
}

function getInteractionFilters(actor: any): FilterGroup[] {
	const costs = ['action', 'bonusAction', 'reaction', 'day'].map((value) => ({
		key: `cost:${value}`,
		label: _loc(
			value === 'day'
				? 'A5E.interactionsPage.takesDays'
				: (CONFIG.A5E.abilityActivationTypes as Record<string, string>)[value],
		),
	}));

	const tags = new Set(
		[...actor.items].filter((item: any) => item.type === 'interaction').flatMap(getInteractionTags),
	);
	const rolls = [
		...Object.entries(CONFIG.A5E.skills),
		...Object.entries(CONFIG.A5E.abilities),
		['tool', 'A5E.interactionsPage.tools'],
	]
		.filter(([value]) => tags.has(`roll:${value}`))
		.map(([value, label]) => ({ key: `roll:${value}`, label: _loc(label as string) }));

	return [
		{ id: 'cost', label: _loc('A5E.listTools.actionCost'), options: costs },
		{ id: 'roll', label: _loc('A5E.interactionsPage.roll'), options: rolls },
		{
			id: 'other',
			label: _loc('A5E.listTools.other'),
			options: [{ key: 'other:uses', label: _loc('A5E.interactionsPage.hasUses') }],
		},
	];
}

/** Gets the filter keys an interaction answers to. */
function getInteractionTags(item: any): string[] {
	const actions: any[] = [...(item.actions?.values() ?? [])];
	const costs = actions.map((action) => `cost:${action.activation?.type || 'none'}`);

	const rolls = actions.flatMap((action) => {
		// Tags Craft and Engineering as "Tools" alone, as they take any ability.
		if (getCheckText([action]) === _loc('A5E.interactionsPage.toolCheck')) return ['roll:tool'];

		return Object.values<any>(action.rolls ?? {}).flatMap((roll) => {
			if (roll.type === 'toolCheck') return ['roll:tool'];
			const value = roll.type === 'skillCheck' ? roll.skill : roll.ability;
			return value && roll.type !== 'attack' ? [`roll:${value}`] : [];
		});
	});

	const hasUses = !!item.system.uses?.max || actions.some((action) => action.uses?.max);

	return [...new Set([...costs, ...rolls]), ...(hasUses ? ['other:uses'] : [])];
}

function getInteractionSorts(): SortOrder[] {
	const byName = (a: any, b: any) => a.name.localeCompare(b.name);

	return [
		{ id: 'mine', label: _loc('A5E.listTools.myOrder'), icon: 'fa-solid fa-grip-lines' },
		{
			id: 'name',
			label: _loc('A5E.listTools.nameAscending'),
			icon: 'fa-solid fa-arrow-down-a-z',
			compare: byName,
		},
		{
			id: 'nameDescending',
			label: _loc('A5E.listTools.nameDescending'),
			icon: 'fa-solid fa-arrow-up-z-a',
			compare: (a, b) => byName(b, a),
		},
	];
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Puts an interaction without a type under Other, so it stays on the page. */
function getType(item: any): InteractionType {
	const { interactionType } = item.system;
	return INTERACTION_TYPES.find((type) => type === interactionType) ?? 'other';
}

function isRule(item: any): boolean {
	return getType(item) === 'basicAction' && !item.actions?.size;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type InteractionType = (typeof INTERACTION_TYPES)[number];

interface InteractionGroup {
	type: InteractionType;
	interactions: any[];
	rules: any[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getInteractionFilters,
	getInteractionGroups,
	getInteractionSorts,
	getInteractionTags,
	INTERACTION_TYPES,
	type InteractionGroup,
	type InteractionType,
};
