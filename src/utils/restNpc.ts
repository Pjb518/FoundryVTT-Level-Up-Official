import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { diesAtZero } from '#utils/diesAtZero.ts';

/** Takes a long rest without asking, then fills what that rest leaves used. */
async function restNpc(actor: any) {
	if (isDead(actor)) {
		ui.notifications.warn(game.i18n.format('A5E.sidebar.deadCannotRest', { name: actor.name }));
		return;
	}

	// Ignores Supply, as the rest would add Fatigue without it.
	await actor.triggerRest({ restType: 'long', haven: true, ignoreSupply: true });

	await actor.update(getActorUpdates(actor));
	await actor.updateEmbeddedDocuments('Item', getUsesUpdates(actor));
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function isDead(actor: any): boolean {
	if (actor.statuses.has('dead')) return true;

	const { hp, death } = actor.system.attributes;
	return diesAtZero(actor) ? hp.value <= 0 : death.failure >= 3;
}

/** Fills Hit Dice, artifact charges and the actor's own resources with uses. */
function getActorUpdates(actor: any): Record<string, unknown> {
	const { attributes, resources, spellResources } = actor.system;
	const updates: Record<string, unknown> = {
		'system.spellResources.artifactCharges.current': spellResources.artifactCharges.max,
	};

	for (const [die, { total }] of Object.entries<any>(attributes.hitDice)) {
		updates[`system.attributes.hitDice.${die}.current`] = total;
	}

	for (const resource of Object.values<any>(resources ?? {})) {
		const hasUses =
			(resource.type === 'uses' && resource.max) ||
			(resource.type === 'dice' && (resource.max || resource.consumeType !== 'none'));

		if (hasUses) Object.assign(updates, resource.resetResource(false).data);
	}

	return updates;
}

/**
 * Fills every item and Action use that has a maximum.
 *
 * Takes uses of every period, unless periods are given.
 */
function getUsesUpdates(actor: any, periods?: string[]): Record<string, unknown>[] {
	return [...actor.items].flatMap((item: any) => {
		const rollData = actor.getRollData(item);
		const updates: Record<string, unknown> = {};

		const fill = (path: string, uses: any) => {
			if (!uses?.max || (periods && !periods.includes(uses.per))) return;

			const value = getDeterministicBonus(uses.max, rollData);
			if (value && value !== uses.value) updates[path] = value;
		};

		fill('system.uses.value', item.system.uses);

		for (const [id, action] of item.actions?.entries() ?? []) {
			fill(`system.actions.${id}.uses.value`, action.uses);
		}

		return foundry.utils.isEmpty(updates) ? [] : [{ _id: item.id, ...updates }];
	});
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getUsesUpdates, restNpc };
