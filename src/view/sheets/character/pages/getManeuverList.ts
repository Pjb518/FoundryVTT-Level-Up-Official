import type { FilterGroup, SortOrder } from '../../list/listTools.ts';
import {
	canPayExertion,
	getExertionSpends,
	getTraditionName,
} from '../../rows/getManeuverDetails.ts';

/** Lists the quick switch's choices, and the action cost each shows. */
const MANEUVER_KINDS = ['all', 'action', 'bonusAction', 'reaction', 'stance'];

/** Groups the actor's Maneuvers by degree, Basic first, leaving out empty degrees. */
function getManeuverGroups(actor: any): ManeuverGroup[] {
	const maneuvers = [...actor.items]
		.filter((item: any) => item.type === 'maneuver')
		.sort((a: any, b: any) => a.sort - b.sort);
	const degrees = [...new Set(maneuvers.map((m: any) => m.system.degree as number))];

	return degrees
		.sort((a, b) => a - b)
		.map((degree) => ({
			degree,
			maneuvers: maneuvers.filter((m: any) => m.system.degree === degree),
		}));
}

function getManeuverFilters(actor: any): FilterGroup[] {
	const traditions = new Set<string>(
		[...actor.items]
			.filter((item: any) => item.type === 'maneuver' && item.system.tradition)
			.map((item: any) => item.system.tradition),
	);
	// Leaves out the common costs, which the quick switch offers.
	const costs = Object.entries(CONFIG.A5E.abilityActivationTypes).filter(
		([value]) => !MANEUVER_KINDS.includes(value),
	);

	const groups: FilterGroup[] = [
		{
			id: 'tradition',
			label: _loc('A5E.maneuversPage.tradition'),
			options: [...traditions]
				.map((value) => ({ key: `tradition:${value}`, label: getTraditionName(value) }))
				.sort((a, b) => a.label.localeCompare(b.label)),
		},
		{
			id: 'cost',
			label: _loc('A5E.listTools.actionCost'),
			options: costs.map(([value, label]) => ({ key: `cost:${value}`, label: _loc(label) })),
		},
		{
			id: 'other',
			label: _loc('A5E.listTools.other'),
			options: [
				['affordable', 'A5E.maneuversPage.affordable'],
				['bloodied', 'A5E.featuresPage.needsBloodied'],
				['concentration', 'A5E.SpellConcentration'],
			].map(([value, label]) => ({ key: `other:${value}`, label: _loc(label) })),
		},
	];

	return groups.filter((group) => group.options.length);
}

/** Gets the filter keys a Maneuver answers to. */
function getManeuverTags(actor: any, item: any): string[] {
	const system = item.system;
	const actions: any[] = [...(item.actions?.values() ?? [])];
	const tags = actions.map((action) => `cost:${action.activation?.type || 'none'}`);

	if (system.tradition) tags.push(`tradition:${system.tradition}`);
	if (canPayExertion(actor, item, null)) tags.push('other:affordable');
	if (system.requiresBloodied) tags.push('other:bloodied');
	if (system.concentration || actions.some((action) => action.requiresConcentration)) {
		tags.push('other:concentration');
	}

	return tags;
}

function getManeuverSorts(): SortOrder[] {
	const byName = (a: any, b: any) => a.name.localeCompare(b.name);
	const cost = (item: any) => getExertionSpends(item, null)[0] ?? 0;
	// Sorts Maneuvers without a tradition last.
	const byTradition = (a: any, b: any) => {
		const [first, second] = [a, b].map((item) => getTraditionName(item.system.tradition));
		if (!first || !second) return Number(!first) - Number(!second);

		return first.localeCompare(second);
	};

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
		{
			id: 'tradition',
			label: _loc('A5E.maneuversPage.byTradition'),
			icon: 'fa-solid fa-flag',
			compare: byTradition,
		},
		{
			id: 'exertion',
			label: _loc('A5E.maneuversPage.byExertion'),
			icon: 'fa-solid fa-arrow-down-1-9',
			compare: (a, b) => cost(a) - cost(b),
		},
	];
}

/** Says whether a Maneuver shows under the quick switch. */
function isOfManeuverKind(item: any, kind: string): boolean {
	if (kind === 'all') return true;
	if (kind === 'stance') return !!item.system.isStance;

	return [...(item.actions?.values() ?? [])].some((a: any) => a.activation?.type === kind);
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ManeuverGroup {
	degree: number;
	maneuvers: any[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getManeuverFilters,
	getManeuverGroups,
	getManeuverSorts,
	getManeuverTags,
	isOfManeuverKind,
	MANEUVER_KINDS,
	type ManeuverGroup,
};
