/** Rolls an NPC's Hit Dice as its new base maximum and current HP, doing nothing without any. */
async function rollHitPoints(actor: any, { flavor, post }: { flavor: string; post: boolean }) {
	const { hitPointFormula } = actor;
	if (!hitPointFormula) return;

	const roll = new Roll(hitPointFormula);
	if (post) await roll.toMessage({ flavor }, { rollMode: 'gm' as any });
	else await roll.evaluate();

	await actor.update({
		'system.attributes.hp': { baseMax: roll.total, value: roll.total },
	});
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { rollHitPoints };
