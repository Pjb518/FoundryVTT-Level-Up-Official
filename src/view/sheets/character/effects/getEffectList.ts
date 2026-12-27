/** Groups, sorts and filters the Active Effects of the Character sheet, and says what each row shows. */
import { getActiveStance, isStanceEffect } from '#utils/activeStance.ts';
import { isBoundToConcentration } from '#utils/isBoundToConcentration.ts';
import { isLooseCondition } from '#utils/view/conditionStates.ts';

import type { FilterGroup, SortOrder } from '../../list/listTools.ts';

/** The groups in their order on the page. */
const EFFECT_GROUPS = ['onUse', 'passive', 'plain', 'condition', 'inactive'] as const;

const SOURCE_TYPES = ['object', 'feature', 'spell', 'maneuver'];

/** Sorts every effect on the actor into its group, leaving out the conditions that have a tile. */
function getEffectGroups(actor: any): EffectGroup[] {
	const groups: EffectGroup[] = EFFECT_GROUPS.map((id) => ({ id, effects: [] }));
	const effects = [...actor.allApplicableEffects()].sort((a: any, b: any) => a.sort - b.sort);

	for (const effect of effects) {
		if (effect.type === 'condition' && !isLooseCondition(effect)) continue;

		const id = getGroupId(effect);
		groups.find((group) => group.id === id)?.effects.push(effect);
	}

	return groups;
}

function getGroupName(id: string): string {
	return _loc(`A5E.effectsPage.groups.${id}`);
}

/** Says why a Passive Effect isn't working, or nothing when it isn't waiting on anything. */
function getWaitingReason(effect: any): string {
	if (effect.type !== 'passive') return '';

	const { meetsLevel, meetsItemState, minLevel, activeWhen, item } = effect.system;

	if (!meetsLevel) {
		const slug = minLevel.source === 'class' ? item?.system.class : '';
		if (!slug) return _loc('A5E.effectsPage.needs.level', { level: minLevel.value });

		const cls = item.parent?.classes?.[slug]?.name ?? slug.capitalize();
		return _loc('A5E.effectsPage.needs.classLevel', { class: cls, level: minLevel.value });
	}

	if (meetsItemState) return '';
	if (activeWhen === 'carried') return _loc('A5E.effectsPage.needs.carrying');
	if (activeWhen !== 'attuned') return _loc('A5E.effectsPage.needs.equipping');

	const unequipped = item.system.equippedState !== CONFIG.A5E.EQUIPPED_STATES.EQUIPPED;
	if (!unequipped) return _loc('A5E.effectsPage.needs.attunement');

	return _loc(
		item.system.attuned
			? 'A5E.effectsPage.needs.equipping'
			: 'A5E.effectsPage.needs.equippingAndAttunement',
	);
}

/** Says why an effect has a lock in place of its switch. */
function getLockReason(effect: any): string {
	const waiting = getWaitingReason(effect);
	if (waiting) return waiting;

	return effect.isLocked ? _loc('A5E.effectsPage.controlledByItem') : '';
}

/** Says whether a Passive Effect is an old copy left on the actor, which may be deleted. */
function isLegacyCopy(effect: any): boolean {
	const onActor = effect.parent?.documentName === 'Actor';

	return onActor && effect.type === 'passive' && !!effect.origin?.includes('Item');
}

function isStanceRow(actor: any, effect: any): boolean {
	return effect.parent === actor && isStanceEffect(effect, getActiveStance(actor));
}

/** Says whether the effect ends with what the actor is concentrating on now. */
function isConcentrationEffect(actor: any, effect: any): boolean {
	const concentration = [...actor.effects].find((e: any) => e.statuses.has('concentration'));

	return isBoundToConcentration(effect, (concentration as any)?.system.origin);
}

/** Gets the item an effect lives on or came from, which may belong to someone else. */
function getSourceItem(effect: any): any {
	if (effect.parent?.documentName === 'Item') return effect.parent;

	const uuid = effect.system.origin?.item ?? effect.origin;
	if (!uuid?.includes('Item.')) return null;

	// An Action's effect can name its item inside a longer id.
	return fromUuidSync(uuid.match(/^.*?Item\.[a-zA-Z0-9]+/)[0]);
}

/** Gets the second line of a row, such as "Spell, from Mirela". */
function getSource(actor: any, effect: any): string {
	const item = getSourceItem(effect);
	const originUuid = effect.system.origin?.actor;
	const other = originUuid && originUuid !== actor.uuid ? fromUuidSync(originUuid) : null;
	const name = (other as any)?.name ?? item?.name;

	const type = item?.type ? _loc(`TYPES.Item.${item.type}`) : '';
	const from = name ? _loc('A5E.effectsPage.from', { name }) : '';
	const text = [type, from].filter(Boolean).join(', ');

	return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

function getEffectFilters(): FilterGroup[] {
	const toOptions = (group: string, entries: [string, string][]) =>
		entries.map(([value, label]) => ({ key: `${group}:${value}`, label: _loc(label) }));

	return [
		{
			id: 'state',
			label: _loc('A5E.effectsPage.filters.state'),
			options: toOptions('state', [
				['active', 'A5E.effectsPage.filters.active'],
				['inactive', 'A5E.effectsPage.filters.inactive'],
			]),
		},
		{
			id: 'other',
			label: _loc('A5E.listTools.other'),
			options: toOptions('other', [
				['duration', 'A5E.effectsPage.filters.duration'],
				['triggers', 'A5E.effectsPage.filters.triggers'],
			]),
		},
		{
			id: 'source',
			label: _loc('A5E.effectsPage.filters.source'),
			options: toOptions('source', [
				...SOURCE_TYPES.map((type): [string, string] => [type, `TYPES.Item.${type}`]),
				['none', 'A5E.effectsPage.filters.noItem'],
			]),
		},
	];
}

/** Gets the filter keys an effect answers to. */
function getEffectTags(effect: any): string[] {
	const type = getSourceItem(effect)?.type;
	const tags = [
		`state:${effect.active ? 'active' : 'inactive'}`,
		`source:${SOURCE_TYPES.includes(type) ? type : 'none'}`,
	];

	if (effect.isTemporary) tags.push('other:duration');
	if (effect.system.triggers?.length) tags.push('other:triggers');

	return tags;
}

/** Offers the sort orders, taking how many seconds an effect has left. */
function getEffectSorts(getSeconds: (effect: any) => number): SortOrder[] {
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
			id: 'timeLeft',
			label: _loc('A5E.effectsPage.byTimeLeft'),
			icon: 'fa-solid fa-clock',
			// Endless effects compare as equal, which keeps their saved order.
			compare: (a, b) => {
				const [first, second] = [getSeconds(a), getSeconds(b)];
				return first === second ? 0 : first - second;
			},
		},
	];
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getGroupId(effect: any): EffectGroup['id'] {
	if (!effect.active) return 'inactive';
	if (effect.type === 'onUse' || effect.type === 'passive') return effect.type;

	return effect.type === 'condition' ? 'condition' : 'plain';
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface EffectGroup {
	id: (typeof EFFECT_GROUPS)[number];
	effects: any[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getEffectFilters,
	getEffectGroups,
	getEffectSorts,
	getEffectTags,
	getGroupName,
	getLockReason,
	getSource,
	getSourceItem,
	getWaitingReason,
	isConcentrationEffect,
	isLegacyCopy,
	isStanceRow,
	type EffectGroup,
};
