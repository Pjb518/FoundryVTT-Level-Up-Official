/** Rolls an NPC's Hit Dice as its new base maximum and current HP, doing nothing without any. */
async function rollHitPoints(actor: any, { flavor, post, addsBonuses = false }: Options) {
	const { hitPointFormula } = actor;
	if (!hitPointFormula) return;

	const roll = new Roll(hitPointFormula);
	if (post) await roll.toMessage({ flavor }, { rollMode: 'gm' as any });
	else await roll.evaluate();

	// Fills what bonuses put on top of the rolled maximum too, when asked to.
	const bonus = addsBonuses
		? actor.system.attributes.hp.max - actor._source.system.attributes.hp.baseMax
		: 0;

	await actor.update({
		'system.attributes.hp': { baseMax: roll.total, value: roll.total! + bonus },
	});
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type Options = { flavor: string; post: boolean; addsBonuses?: boolean };

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { rollHitPoints };
