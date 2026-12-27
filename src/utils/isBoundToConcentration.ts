/** Says whether an effect ends with the concentration that has this origin. */
function isBoundToConcentration(effect: any, origin: any): boolean {
	if (!origin?.actor) return false;
	if (effect.type !== 'onUse' || !effect.system.endsWithConcentration) return false;

	const bound = effect.system.origin;
	if (origin.message) return bound.message === origin.message;

	return (
		bound.actor === origin.actor && bound.item === origin.item && bound.action === origin.action
	);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isBoundToConcentration };
