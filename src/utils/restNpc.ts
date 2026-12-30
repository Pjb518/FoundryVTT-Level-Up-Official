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
	await actor.updateEmbeddedDocuments('Item', getItemUpdates(actor));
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

/** Fills every item and Action use that has a maximum, whatever its period. */
function getItemUpdates(actor: any): Record<string, unknown>[] {
	return [...actor.items].flatMap((item: any) => {
		const rollData = actor.getRollData(item);
		const updates: Record<string, unknown> = {};

		const fill = (path: string, max: string | number | undefined) => {
			const value = max ? getDeterministicBonus(max, rollData) : null;
			if (value) updates[path] = value;
		};

		fill('system.uses.value', item.system.uses?.max);

		for (const [id, action] of item.actions?.entries() ?? []) {
			fill(`system.actions.${id}.uses.value`, action.uses?.max);
		}

		return foundry.utils.isEmpty(updates) ? [] : [{ _id: item.id, ...updates }];
	});
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { restNpc };
