import type { FilterGroup, SortOrder } from '../../list/listTools.ts';
import {
	findGrantingItem,
	getFeatureLevel,
	isUsableFeature,
} from '../../rows/getFeatureDetails.ts';

/** Orders the groups after the Classes. */
const FEATURE_GROUPS = [
	'class',
	'heritage',
	'culture',
	'background',
	'destiny',
	'feat',
	'knack',
	'paragon',
	'boon',
	'naturalWeapon',
	'legendaryAction',
	'followerFeature',
	'monster',
	'driverFeature',
	'other',
];

/** Lists the groups whose item is their heading. */
const HEADED_GROUPS = ['heritage', 'culture', 'background', 'destiny'];

/** Sorts the actor's Features under the item or type they come from. */
function getFeatureGroups(actor: any): FeatureGroup[] {
	const items = [...actor.items].sort((a: any, b: any) => a.sort - b.sort);
	const ofType = (type: string) => items.filter((item: any) => item.type === type);

	const classes = ofType('class');
	const slugs = new Set(classes.map((cls: any) => cls.slug));
	// Keeps an Archetype without its Class, so it can still be opened and deleted.
	const orphans = ofType('archetype').filter((a: any) => !slugs.has(a.system.class));

	const groups: FeatureGroup[] = [...classes, ...orphans].map((item: any) => ({
		id: `item:${item.id}`,
		type: 'class',
		item,
		features: [],
	}));

	for (const type of FEATURE_GROUPS) {
		const heads = HEADED_GROUPS.includes(type) ? ofType(type) : [];

		if (!heads.length) groups.push({ id: type, type, item: null, features: [] });
		else {
			groups.push(
				...heads.map((item: any) => ({ id: `item:${item.id}`, type, item, features: [] })),
			);
		}
	}

	const byId = new Map(groups.map((group) => [group.id, group]));

	for (const feature of ofType('feature')) {
		const type = FEATURE_GROUPS.includes(feature.system.featureType)
			? feature.system.featureType
			: 'other';
		const head = getHead(actor, feature, type, classes);
		const group =
			byId.get(`item:${head?.id}`) ?? groups.find((g) => g.type === type && !isClassHead(g));

		group?.features.push(feature);
	}

	return groups;
}

/** Gets the group's name, for a group without an item of its own. */
function getGroupName(type: string): string {
	return _loc(`A5E.featuresPage.groups.${type}`);
}

function getFeatureFilters(): FilterGroup[] {
	const toOptions = (group: string, entries: [string, string][]) =>
		entries.map(([value, label]) => ({ key: `${group}:${value}`, label: _loc(label) }));

	return [
		{
			id: 'cost',
			label: _loc('A5E.listTools.actionCost'),
			options: toOptions('cost', Object.entries(CONFIG.A5E.abilityActivationTypes)),
		},
		{
			id: 'other',
			label: _loc('A5E.listTools.other'),
			options: toOptions('other', [
				['hasUses', 'A5E.featuresPage.hasUses'],
				['outOfUses', 'A5E.featuresPage.outOfUses'],
				['bloodied', 'A5E.featuresPage.needsBloodied'],
				['concentration', 'A5E.SpellConcentration'],
			]),
		},
	];
}

/** Gets the filter keys a Feature answers to. */
function getFeatureTags(item: any): string[] {
	const system = item.system;
	const actions: any[] = [...(item.actions?.values() ?? [])];
	const tags = actions.map((action) => `cost:${action.activation?.type || 'none'}`);

	const uses = [system.uses, ...actions.map((action) => action.uses)].filter((u) => u?.max);
	if (uses.length) tags.push('other:hasUses');
	if (uses.some((u) => !u.value)) tags.push('other:outOfUses');

	if (system.requiresBloodied) tags.push('other:bloodied');
	if (system.concentration || actions.some((action) => action.requiresConcentration)) {
		tags.push('other:concentration');
	}

	return tags;
}

function getFeatureSorts(actor: any): SortOrder[] {
	const byName = (a: any, b: any) => a.name.localeCompare(b.name);
	// Sorts Features without a known level last.
	const level = (item: any) => getFeatureLevel(actor, item) ?? 99;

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
			id: 'level',
			label: _loc('A5E.featuresPage.byLevel'),
			icon: 'fa-solid fa-arrow-down-1-9',
			compare: (a, b) => level(a) - level(b),
		},
	];
}

/** Says whether a Feature shows under the All, Usable or Passive switch. */
function isOfKind(item: any, kind: string): boolean {
	return kind === 'all' || (kind === 'usable') === isUsableFeature(item);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getHead(actor: any, feature: any, type: string, classes: any[]): any {
	if (HEADED_GROUPS.includes(type)) return findGrantingItem(actor, feature, [type]);
	if (type !== 'class') return null;

	const named = (feature.system.classes || feature.system.class || '').slugify({ strict: true });
	const source = findGrantingItem(actor, feature, ['class', 'archetype']);
	const slug = named || (source?.type === 'archetype' ? source.system.class : source?.slug);

	return classes.find((cls: any) => cls.slug === slug);
}

/** Gives a Class only its own Features, while other items also take those nothing granted. */
function isClassHead(group: FeatureGroup): boolean {
	return group.type === 'class' && !!group.item;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface FeatureGroup {
	id: string;
	type: string;
	/** Holds the item that is the group's heading. */
	item: any;
	features: any[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getFeatureFilters,
	getFeatureGroups,
	getFeatureSorts,
	getFeatureTags,
	getGroupName,
	isOfKind,
	type FeatureGroup,
};
