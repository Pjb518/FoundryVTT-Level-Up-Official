import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { getLegendaryPool } from '#utils/sheets/lists/getStatBlockGroups.ts';
import { isNewSheetNpc } from '#utils/sheets/usesNewSheet.ts';

/**
 * Takes the cost of a used legendary action from the NPC's pool.
 *
 * Sharing to chat reports the same hook without an `actionId`, and spends nothing.
 */
function spendLegendaryActions(item: any, { actionId, action, dialog }: ActivationData) {
	const actor = item.actor;
	if (!actionId || !isNewSheetNpc(actor)) return;
	if (action?.activation?.type !== 'legendaryAction') return;

	const pool = getLegendaryPool(actor);
	if (!pool || !getPoolMax(actor, pool)) return;
	if (pool.id === item.id && spentOwnUses(action, dialog)) return;

	const value = Math.max((pool.system.uses.value ?? 0) - getCost(action), 0);
	void pool.update({ 'system.uses.value': value });
}

/** Says whether the pool pays for the action, so another item keeps its own uses. */
function paidByPool(item: any, action: any): boolean {
	const actor = item.actor;
	if (!isNewSheetNpc(actor) || action?.activation?.type !== 'legendaryAction') return false;

	const pool = getLegendaryPool(actor);

	return !!pool && pool.id !== item.id && !!getPoolMax(actor, pool);
}

/** Says whether enough is left in the pool, which only dims a row. */
function canPayLegendary(actor: any, action: any): boolean {
	if (actor?.type !== 'npc' || action?.activation?.type !== 'legendaryAction') return true;

	const pool = getLegendaryPool(actor);
	const uses = (pool?.reactive ?? pool)?.system.uses;

	return !pool || !getPoolMax(actor, pool) || (uses.value ?? 0) >= getCost(action);
}

/** Reads the pool's maximum as a number, as compendium pools without one store "0". */
function getPoolMax(actor: any, pool: any): number {
	const max = (pool.reactive ?? pool).system.uses?.max;
	return max ? (getDeterministicBonus(max, actor.getRollData(pool)) ?? 0) : 0;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getCost(action: any): number {
	return Number(action.activation.cost) || 1;
}

/** Says whether the activation itself took from the used item's uses. */
function spentOwnUses(action: any, dialog: ActivationData['dialog']): boolean {
	if (!((dialog?.consumptionData?.itemUses?.quantity ?? 0) > 0)) return false;

	return (dialog?.selectedConsumers ?? []).some(
		(id) => action.consumers?.[id]?.type === 'itemUses',
	);
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ActivationData {
	actionId?: string;
	action?: any;
	/** Holds what the activation dialog submitted, or the defaults when it was skipped. */
	dialog?: {
		selectedConsumers?: string[];
		consumptionData?: { itemUses?: { quantity?: number } };
	};
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { canPayLegendary, paidByPool, spendLegendaryActions };
