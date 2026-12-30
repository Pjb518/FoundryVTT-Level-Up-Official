import { getCombatId } from '#stores/sheets/getCombatId.svelte.ts';
import { getSheetView } from '#stores/sheetView.svelte.ts';
import { usesNewSheet } from '#utils/sheets/usesNewSheet.ts';

/** Lists the activation costs that have a mark, which are also the turn board's columns. */
const TURN_COSTS = ['action', 'bonusAction', 'reaction'] as const;

/**
 * Reads which costs a creature has spent in the given combat.
 *
 * Marks made in another combat, or outside this one, count as cleared.
 */
function getSpentMarks(actor: any, combatId: string | null): SpentMarks {
	const stored = actor.flags?.a5e?.spentMarks;
	const current = stored?.combatId === combatId ? stored : null;

	return {
		action: !!current?.action,
		bonusAction: !!current?.bonusAction,
		reaction: !!current?.reaction,
	};
}

async function setSpentMark(actor: any, cost: TurnCost, spent: boolean) {
	const combatId = getCombatId(actor);
	const marks = { combatId, ...getSpentMarks(actor, combatId), [cost]: spent };

	await actor.update({ 'flags.a5e.spentMarks': marks });
}

async function clearSpentMarks(actor: any) {
	if (actor.flags?.a5e?.spentMarks) await actor.unsetFlag('a5e', 'spentMarks');
}

/**
 * Marks the cost of a used Action.
 *
 * Sharing to chat reports the same hook without an `actionId`, and marks nothing.
 */
function markUsedAction(item: any, { actionId, action }: { actionId?: string; action?: any }) {
	const actor = item.actor;
	const isNpc = actor?.type === 'npc' && usesNewSheet(actor);
	if (!actionId || (actor?.type !== 'character' && !isNpc)) return;

	let cost = action?.activation?.type;
	// Counts an NPC's weapon as an action, as most have the cost "none".
	const isWeapon = item.type === 'object' && item.system.objectType === 'weapon';
	if (isNpc && isWeapon && (!cost || cost === 'none')) cost = 'action';
	if (!isTurnCost(cost)) return;

	// Skips marking outside a combat and the combat view, so no marks are left behind.
	if (!getCombatId(actor) && getSheetView(actor.uuid) !== 'combat') return;

	void setSpentMark(actor, cost, true);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function isTurnCost(cost: unknown): cost is TurnCost {
	return (TURN_COSTS as readonly unknown[]).includes(cost);
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type TurnCost = (typeof TURN_COSTS)[number];

type SpentMarks = Record<TurnCost, boolean>;

// ----------------------------------------------
// Exports
// ----------------------------------------------
export type { SpentMarks, TurnCost };
export { clearSpentMarks, getSpentMarks, isTurnCost, markUsedAction, setSpentMark, TURN_COSTS };
