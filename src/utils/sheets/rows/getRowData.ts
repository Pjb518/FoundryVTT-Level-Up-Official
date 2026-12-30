import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { getActiveStance } from '#utils/activeStance.ts';
import { isConcentratingOn } from '#utils/concentration.ts';
import { canPayLegendary } from '#utils/legendaryActions.ts';
import { getSpellState, type SpellState } from '#utils/sheets/lists/getSpellList.ts';
import getActivationCostLabel from '#utils/summaries/getActivationCostLabel.ts';
import getRangeLabels from '#utils/summaries/getRangeLabels.ts';

import { getDiceText } from './getDiceText.ts';
import {
	getExcerpt,
	getFeatureLevel,
	getFeatureOrigin,
	isUsableFeature,
} from './getFeatureDetails.ts';
import { getActivityCosts, getCheckText } from './getInteractionDetails.ts';
import {
	canPayExertion,
	getManeuverOrigin,
	getSaveFact,
	getTraditionName,
} from './getManeuverDetails.ts';
import { getDamageText, getHealingText } from './getRollText.ts';
import { getCostLeftText, getRowSpellCost } from './getRowSpellCost.ts';

/** Gathers what a row shows of an item, or of one of its Actions. */
function getRowData(
	actor: any,
	item: any,
	actionId: string | null,
	{ omitDamage = false, omitRarity = false, showDice = false } = {},
): RowData {
	const system = item.system;
	const isObject = item.type === 'object';
	const concealed = isObject && system.unidentified && !game.user?.isGM;

	const actions: [string, any][] = [...(item.actions?.entries() ?? [])];
	const single = actions.length === 1 ? actions[0] : null;
	const action = actionId ? item.actions.get(actionId) : (single?.[1] ?? null);

	const isContainer = !actionId && isObject && system.objectType === 'container';
	const holds = isContainer && !concealed ? getCapacity(item) : null;
	// Folds a single Action into its item's row.
	const listsActions = !actionId && actions.length > 1;
	const merged = !actionId && !listsActions ? (single?.[0] ?? null) : null;

	const rarity =
		!actionId && isObject && !concealed && system.rarity && system.rarity !== 'mundane'
			? system.rarity
			: '';

	const isFeature = !actionId && item.type === 'feature';
	const spellCost = item.type === 'spell' ? getSpellDisplay(actor, item, actionId) : null;
	const isManeuver = item.type === 'maneuver';
	const facts = getFacts(actor, item, {
		actionId,
		action,
		actions,
		rarity: omitRarity ? '' : rarity,
		concealed,
		listsActions,
		omitDamage,
		showDice,
	});

	const concentrating = isConcentratingOn(actor, item, actionId);

	return {
		name: actionId ? action.name : item.name,
		img: (actionId ? action.img : null) ?? item.img ?? 'icons/svg/item-bag.svg',
		rarity,
		facts:
			item.type === 'interaction'
				? getInteractionFacts(item, actionId ? action : null, omitDamage)
				: isFeature
					? getFeatureFacts(item, facts)
					: // Core has no room for the tradition.
						isManeuver && !actionId && !omitDamage
						? [getTraditionName(system.tradition), ...facts].filter(Boolean)
						: facts,
		level: isFeature ? getFeatureLevel(actor, item) : null,
		origin: isFeature
			? getFeatureOrigin(actor, item)
			: isManeuver
				? getManeuverOrigin(actor, item, actionId)
				: [],
		stance:
			!actionId && isManeuver && system.isStance
				? getActiveStance(actor)?.id === item.id
					? 'active'
					: 'idle'
				: '',
		low: (isManeuver && !canPayExertion(actor, item, actionId)) || !canPayLegendary(actor, action),
		bloodied: getBloodied(actor, item),
		cost: getCost(item, listsActions ? null : action),
		costLeft: spellCost?.left ?? '',
		short: !!spellCost?.short,
		// Lights the mark for an item listing its Actions, even if it isn't flagged itself.
		concentration:
			concentrating || !!(action?.requiresConcentration || (!actionId && system.concentration)),
		concentrating,
		actionIds: listsActions ? actions.map(([id]) => id) : [],
		spent: isSpent(actor, item, actionId) || (!!merged && isSpent(actor, item, merged)),
		ammo: listsActions ? null : getAmmunition(actor, item, actionId ?? single?.[0] ?? null),
		isContainer,
		isEmpty: isContainer && !item.containerItems?.size,
		capacity: holds?.text ?? '',
		overfull: !!holds?.over,
		quantity: !actionId && isObject ? (system.quantity ?? 1) : null,
		equipped:
			!actionId &&
			isObject &&
			!system.containerId &&
			system.equippedState === CONFIG.A5E.EQUIPPED_STATES.EQUIPPED,
		usesQuantity: actions.some(([, a]) =>
			Object.values(a.consumers ?? {}).some((c: any) => c.type === 'quantity'),
		),
		damaged:
			!actionId && isObject && !game.settings.get('a5e', 'hideBrokenAndDamaged')
				? (system.damagedState ?? 0)
				: 0,
		attunement:
			!actionId && isObject && !concealed && system.requiresAttunement
				? system.attuned
					? 'attuned'
					: 'needed'
				: '',
		favorite: !actionId && !!system.favorite,
		hidden: !actionId && !!system.hidden,
		hasActions: !!actions.length,
		concealed,
		spell: item.type === 'spell' && !actionId ? getSpellState(item) : '',
		ritual: item.type === 'spell' && !actionId && !!system.ritual,
	};
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getFacts(actor: any, item: any, context: FactContext): string[] {
	const { actionId, action, actions, rarity, concealed, listsActions, omitDamage, showDice } =
		context;
	const facts: string[] = [];

	if (rarity) facts.push(_loc(CONFIG.A5E.itemRarity[rarity] ?? rarity));
	if (concealed) return facts;

	if (listsActions) {
		facts.push(_loc('A5E.rows.actionCount', { count: actions.length }));
		return facts;
	}

	if (actionId && action.activation?.type) {
		facts.push(getActivationCostLabel(item, action) ?? '');
	}

	if (item.system.objectType === 'armor' && item.system.ac?.formula) {
		const ac = getDeterministicBonus(item.system.ac.formula, actor.getRollData(item));
		if (ac) facts.push(_loc('A5E.rows.armorClass', { value: ac }));
	}

	if (action && item.type === 'spell') {
		// Lists range, then save or attack, then what it does.
		facts.push(getRangeLabels(action), getSaveFact(action) || getAttackFact(action));
		const rollData = actor.getRollData(item);
		facts.push(
			omitDamage ? '' : getDamageText(action, rollData) || getHealingText(action, rollData),
		);
		return facts.filter(Boolean);
	}

	if (action) {
		const damage = omitDamage ? '' : getDamageText(action, actor.getRollData(item));
		facts.push(damage, getRangeLabels(action));
	}
	if (item.type === 'maneuver' || item.type === 'hacking') facts.push(getSaveFact(action));
	if (showDice && !actionId) facts.push(getDiceText(item));

	return facts.filter(Boolean);
}

function getAttackFact(action: any): string {
	return action.getRollsByType().attack?.length ? _loc('A5E.spellsPage.spellAttack') : '';
}

/**
 * Gets the check to roll, or the start of the text.
 *
 * Core has no cost column, so a cost that is not a turn cost goes in front there.
 */
function getInteractionFacts(item: any, action: any, onCore: boolean): string[] {
	if (action) {
		return [getActivationCostLabel(item, action) ?? '', getCheckText([action])].filter(Boolean);
	}

	const actions: any[] = [...(item.actions?.values() ?? [])];
	const long = onCore
		? actions.filter((a) => ['minute', 'hour', 'day'].includes(a.activation?.type))
		: [];
	const text = getCheckText(actions) || getExcerpt(item.system.description, item);

	return [...getActivityCosts(long), text].filter(Boolean);
}

/** Puts a follower Feature's type first, and shows the start of a passive Feature's text. */
function getFeatureFacts(item: any, facts: string[]): string[] {
	const { followerType, featureType, description } = item.system;
	const follower =
		featureType === 'followerFeature' && followerType
			? _loc((CONFIG.A5E.followerTypes as Record<string, string>)[followerType] ?? followerType)
			: '';
	const rest = isUsableFeature(item) ? facts : [getExcerpt(description, item)];

	return [follower, ...rest].filter(Boolean);
}

/** Gets the art's words about a spell's cost, and whether too little is left for it. */
function getSpellDisplay(actor: any, item: any, actionId: string | null) {
	const { level, ritual, atWill } = item.system;
	// Cantrips never say "At will", and neither dim nor are said to.
	if (atWill && level > 0) return { left: _loc('A5E.spellsPage.atWill'), short: false };

	const cost = getRowSpellCost(actor, item, actionId);
	if (!cost) return null;

	return { left: getCostLeftText(cost), short: cost.low && level > 0 && !ritual };
}

/** Says whether a row needs its creature bloodied, and whether it is. Spells show nothing. */
function getBloodied(actor: any, item: any): RowData['bloodied'] {
	if (item.type === 'spell' || !item.system.requiresBloodied) return '';

	return actor.isBloodied ? 'active' : 'waiting';
}

/** Gets the letter on the art and its tooltip, for the costs that matter in a turn. */
function getCost(item: any, action: any) {
	const type = action?.activation?.type;
	const letters = ['action', 'bonusAction', 'reaction', 'legendaryAction'];
	if (!letters.includes(type)) return null;

	let letter = _loc(`A5E.rows.costLetter.${type}`);
	if (type === 'legendaryAction' && action.activation.cost > 1) {
		letter = `${action.activation.cost}${letter}`;
	}

	return { letter, tooltip: getActivationCostLabel(item, action) ?? '' };
}

function getAmmunition(actor: any, item: any, actionId: string | null) {
	if (!actionId) return null;

	const consumers = Object.entries<any>(item.actions.get(actionId)?.consumers ?? {});
	const consumer = consumers.find(([, c]) => c?.type === 'ammunition');
	if (!consumer) return null;

	const options = actor.items
		.filter((i: any) => i.type === 'object' && i.system.objectType === 'ammunition')
		.map((i: any) => ({ id: i.id, name: i.name, quantity: i.system.quantity }))
		.sort((a: any, b: any) => a.name.localeCompare(b.name));

	return {
		path: `system.actions.${actionId}.consumers.${consumer[0]}.itemId`,
		selected: consumer[1].itemId as string,
		options: options as { id: string; name: string; quantity: number }[],
	};
}

function getCapacity(item: any) {
	if (!item.system.capacity?.value || !item.containerItems) return null;

	const { value, max } = item.containerItems.capacity();
	const text = _loc(`A5E.rows.holds.${item.system.capacity.type}`, {
		value: Math.round(value * 10) / 10,
		max,
	});

	return { text, over: value > max };
}

function isSpent(actor: any, item: any, actionId: string | null): boolean {
	const uses = actionId ? item.actions.get(actionId)?.uses : item.system.uses;
	if (!uses?.max || String(uses.max).includes('@resource.')) return false;

	return !uses.value && getDeterministicBonus(uses.max, actor.getRollData(item)) > 0;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface FactContext {
	actionId: string | null;
	action: any;
	actions: [string, any][];
	rarity: string;
	concealed: boolean;
	listsActions: boolean;
	omitDamage: boolean;
	/** Adds a hacking Maneuver's dice cost, for rows with no column for it. */
	showDice: boolean;
}

interface RowData {
	name: string;
	img: string;
	rarity: string;
	facts: string[];
	/** Holds the level a Feature came at, where known. */
	level: number | null;
	/** Holds where a Feature or Maneuver came from and what it requires. */
	origin: string[];
	/** Says whether this is a stance, and the one the actor is in. */
	stance: '' | 'idle' | 'active';
	/** Costs more than is left, which only dims the row. */
	low: boolean;
	bloodied: '' | 'waiting' | 'active';
	cost: { letter: string; tooltip: string } | null;
	/** Says what a spell's cost leaves to pay it with. */
	costLeft: string;
	/** Marks a spell with too little left to pay for it, which dims its art and cost. */
	short: boolean;
	concentration: boolean;
	/** Says whether the actor concentrates on this now. */
	concentrating: boolean;
	/** Lists the Actions under the row. */
	actionIds: string[];
	spent: boolean;
	ammo: ReturnType<typeof getAmmunition>;
	isContainer: boolean;
	/** Marks a container with nothing in it. */
	isEmpty: boolean;
	capacity: string;
	/** Marks a container holding more than it has room for. */
	overfull: boolean;
	quantity: number | null;
	equipped: boolean;
	usesQuantity: boolean;
	damaged: number;
	attunement: '' | 'attuned' | 'needed';
	favorite: boolean;
	hidden: boolean;
	hasActions: boolean;
	concealed: boolean;
	/** Stays empty for anything but a spell's own row. */
	spell: SpellState | '';
	ritual: boolean;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getRowData, type RowData };
