/**
 * Get a Roll object which represents the initiative roll for this Combatant.
 *
 * @return {Roll|null}  The Roll instance to use for the combatant, null when cancelled.
 */
export default async function getInitiativeRoll(options) {
	const formula = await this._getInitiativeFormula(options);
	if (!formula) return null;

	const roll = Roll.create(formula);

	const result = await roll.evaluate();
	return result;
}
