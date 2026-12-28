/** Says whether an effect may be deleted, where a Passive Effect on an item belongs to that item. */
function canDeleteEffect(effect: any): boolean {
	return effect.type !== 'passive' || effect.parent?.documentName === 'Actor';
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { canDeleteEffect };
