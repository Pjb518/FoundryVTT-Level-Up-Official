import { usesNewSheet } from '#utils/sheets/usesNewSheet.ts';

/** Tracks the one stance a creature is in, kept on the actor as the stance's item id. */

/** Calls in combat, since reaching 0 HP and falling unconscious both end the stance. */
const ending = new Map<string, Promise<void>>();

function getActiveStance(actor: any): any {
	const item = actor.items.get(actor.flags?.a5e?.activeStance);

	return item?.system.isStance ? item : null;
}

/**
 * Makes a used stance the active one.
 *
 * Only the first Action takes a stance, the others are used while in it. Sharing to chat reports
 * the same hook without an `actionId`.
 */
async function takeStance(item: any, { actionId }: { actionId?: string }) {
	const actor = item.actor;
	if (!canTakeStance(actor) || item.type !== 'maneuver' || !item.system.isStance) return;
	if (!actionId || actionId !== item.actions.keys().next().value) return;

	// Takes the Effect back, as the activation has applied it by now.
	if (isDown(actor)) return deleteStanceEffects(actor, item);

	const current = getActiveStance(actor);
	if (current === item) return;
	if (current) await endStance(actor);

	await actor.setFlag('a5e', 'activeStance', item.id);
}

/** Ends the active stance and the Effect it brought. */
function endStance(actor: any): Promise<void> {
	let pending = ending.get(actor.uuid);
	if (pending) return pending;

	const item = getActiveStance(actor);
	if (!item) return Promise.resolve();

	pending = clearStance(actor, item).finally(() => ending.delete(actor.uuid));
	ending.set(actor.uuid, pending);

	return pending;
}

async function endStanceAtZeroHp(actor: any, changes: any, userId: string) {
	if (game.user?.id !== userId || !changes?.system?.attributes?.hp) return;
	if (actor.system.attributes.hp.value <= 0) await endStance(actor);
}

async function endStanceOnUnconscious(effect: any, userId: string) {
	const actor = effect.parent;
	if (game.user?.id !== userId || !effect.statuses.has('unconscious')) return;
	if (canTakeStance(actor)) await endStance(actor);
}

async function endDeletedStance(item: any, userId: string) {
	const actor = item.actor;
	if (game.user?.id !== userId || actor?.flags?.a5e?.activeStance !== item.id) return;

	await clearStance(actor, item);
}

/** Says whether an effect on the actor is the one the stance brought. */
function isStanceEffect(effect: any, stance: any): boolean {
	return !!stance && effect.type === 'onUse' && effect.system.origin?.item === stance.uuid;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Leaves NPCs on the old sheet alone, which can't show a stance. */
function canTakeStance(actor: any): boolean {
	return actor?.type === 'character' || (actor?.type === 'npc' && usesNewSheet(actor));
}

function isDown(actor: any): boolean {
	return actor.system.attributes.hp.value <= 0 || actor.statuses.has('unconscious');
}

async function clearStance(actor: any, item: any) {
	await actor.unsetFlag('a5e', 'activeStance');
	await deleteStanceEffects(actor, item);
}

/** Deletes the actor's own copies of the stance's On-Use Effects. */
async function deleteStanceEffects(actor: any, item: any) {
	const ids = [...actor.effects.values()]
		.filter((e: any) => isStanceEffect(e, item))
		.map((e: any) => e.id);

	if (ids.length) await actor.deleteEmbeddedDocuments('ActiveEffect', ids);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	endDeletedStance,
	endStance,
	endStanceAtZeroHp,
	endStanceOnUnconscious,
	getActiveStance,
	isStanceEffect,
	takeStance,
};
