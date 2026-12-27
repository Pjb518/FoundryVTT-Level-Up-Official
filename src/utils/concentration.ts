/** Reads what a creature concentrates on, from the origin of its concentration Condition. */

/** Gets the concentration, or null. Its item is null when the Condition was switched on by hand. */
function getConcentration(actor: any): Concentration | null {
	const effect: any = [...actor.effects].find((e: any) => e.statuses.has('concentration'));
	if (!effect) return null;

	const { item: uuid, action } = effect.system.origin ?? {};
	const item = uuid ? (fromUuidSync(uuid, { strict: false }) as any) : null;

	return { effect, item: item ?? null, actionId: action || null };
}

/** Says whether the concentration is on this item, or on this one of its Actions. */
function isConcentratingOn(actor: any, item: any, actionId: string | null = null): boolean {
	const concentration = getConcentration(actor);
	if (concentration?.item?.uuid !== item.uuid) return false;

	return !actionId || concentration?.actionId === actionId;
}

/** Turns the Condition off, which also ends what is bound to it. */
function endConcentration(actor: any): Promise<unknown> {
	return actor.toggleStatusEffect('concentration', { active: false });
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Concentration {
	effect: any;
	item: any;
	actionId: string | null;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { type Concentration, endConcentration, getConcentration, isConcentratingOn };
