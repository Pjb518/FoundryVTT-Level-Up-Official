import type { FilterGroup, SortOrder } from '../../list/listTools.ts';

function getHackingItems(actor: any): any[] {
	return [...actor.items]
		.filter((item: any) => item.type === 'hacking')
		.sort((a: any, b: any) => a.sort - b.sort);
}

function getHackingFilters(): FilterGroup[] {
	const costs = Object.entries(CONFIG.A5E.abilityActivationTypes);

	return [
		{
			id: 'cost',
			label: _loc('A5E.listTools.actionCost'),
			options: costs.map(([value, label]) => ({ key: `cost:${value}`, label: _loc(label) })),
		},
		{
			id: 'other',
			label: _loc('A5E.listTools.other'),
			options: [{ key: 'other:saves', label: _loc('A5E.hackingPage.needsSave') }],
		},
	];
}

/** Gets the filter keys a hacking Maneuver answers to. */
function getHackingTags(item: any): string[] {
	const actions: any[] = [...(item.actions?.values() ?? [])];
	const tags = actions.map((action) => `cost:${action.activation?.type || 'none'}`);
	const asksSave = actions.some((action) =>
		Object.values<any>(action.prompts ?? {}).some((prompt) => prompt.type === 'savingThrow'),
	);

	if (asksSave) tags.push('other:saves');

	return tags;
}

function getHackingSorts(): SortOrder[] {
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
		{
			id: 'dice',
			label: _loc('A5E.hackingPage.byDice'),
			icon: 'fa-solid fa-arrow-down-1-9',
			compare: (a, b) => a.system.diceCost - b.system.diceCost,
		},
	];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getHackingFilters, getHackingItems, getHackingSorts, getHackingTags };
