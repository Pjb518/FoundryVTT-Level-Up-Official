import type { FilterGroup, SortOrder } from '../../list/listTools.ts';

/** Gets the filters the Inventory offers, where only an unlocked sheet lists hidden Objects. */
function getInventoryFilters({ editing }: { editing: boolean }): FilterGroup[] {
	const { abilityActivationTypes, itemRarity } = CONFIG.A5E;
	const toOptions = (group: string, entries: [string, string][]) =>
		entries.map(([value, label]) => ({ key: `${group}:${value}`, label: _loc(label) }));

	const other: [string, string][] = [
		['equipped', 'A5E.listTools.equipped'],
		['attuned', 'A5E.rows.attuned'],
		['needsAttunement', 'A5E.rows.needsAttunement'],
		['bulky', 'A5E.listTools.bulky'],
	];
	if (!game.settings.get('a5e', 'hideBrokenAndDamaged')) {
		other.push(['damaged', 'A5E.listTools.damaged']);
	}
	other.push(['plotItem', 'A5E.listTools.plotItem']);
	if (editing) other.push(['hidden', 'A5E.rows.hidden']);

	return [
		{
			id: 'cost',
			label: _loc('A5E.listTools.actionCost'),
			options: toOptions('cost', Object.entries(abilityActivationTypes)),
		},
		{
			id: 'rarity',
			label: _loc('A5E.listTools.rarity'),
			options: toOptions('rarity', Object.entries(itemRarity)),
		},
		{ id: 'other', label: _loc('A5E.listTools.other'), options: toOptions('other', other) },
	];
}

/** Gets the filter keys an Object answers to, without giving away what is unidentified. */
function getInventoryTags(item: any): string[] {
	const system = item.system;
	const tags: string[] = [];

	const isEquipped = system.equippedState === CONFIG.A5E.EQUIPPED_STATES.EQUIPPED;
	if (isEquipped && !system.containerId) tags.push('other:equipped');
	if (system.bulky) tags.push('other:bulky');
	if (system.damagedState) tags.push('other:damaged');
	if (system.hidden) tags.push('other:hidden');

	if (system.unidentified && !game.user?.isGM) return tags;

	for (const [, action] of item.actions?.entries() ?? []) {
		tags.push(`cost:${action.activation?.type || 'none'}`);
	}
	tags.push(`rarity:${system.rarity || 'mundane'}`);
	if (system.attuned) tags.push('other:attuned');
	if (system.requiresAttunement) tags.push('other:needsAttunement');
	if (system.plotItem) tags.push('other:plotItem');

	return tags;
}

/** Gets the weight of the whole stack, including what a container holds. */
function getStackWeight(item: any): number {
	const { quantity, objectType } = item.system;
	const weight = objectType === 'container' ? item.weight : item.weight * (quantity ?? 1);

	return Math.round(weight * 100) / 100;
}

function getInventorySorts({ showWeight }: { showWeight: boolean }): SortOrder[] {
	const byName = (a: any, b: any) => a.name.localeCompare(b.name);
	const sorts: SortOrder[] = [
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

	if (showWeight) {
		sorts.push({
			id: 'weight',
			label: _loc('A5E.rows.weight'),
			icon: 'fa-solid fa-weight-hanging',
			compare: (a, b) => getStackWeight(b) - getStackWeight(a),
		});
	}

	return sorts;
}

export { getInventoryFilters, getInventorySorts, getInventoryTags, getStackWeight };
