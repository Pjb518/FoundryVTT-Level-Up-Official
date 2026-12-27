/** Sets where an Object is. One that doesn't fit among what is worn stays carried. */
async function setEquippedState(item: any, state: number) {
	const { actor } = item;
	if (!actor) return;

	const { EQUIPPED, CARRIED } = CONFIG.A5E.EQUIPPED_STATES;
	const { objectType } = item.system;

	if (state === EQUIPPED && (objectType === 'armor' || objectType === 'shield')) {
		const isUnderArmor = (o: any) => !!o.system.materialProperties?.includes('underarmor');
		const worn = actor.itemTypes.object.filter(
			(o: any) =>
				o !== item &&
				o.system.equippedState === EQUIPPED &&
				o.system.objectType === objectType &&
				(objectType !== 'armor' || isUnderArmor(o) === isUnderArmor(item)),
		);

		if (worn.length >= (objectType === 'armor' ? 1 : 2)) {
			ui.notifications.warn(_loc(`A5E.armorClass.${objectType}AlreadyEquipped`));
			state = CARRIED;
		}
	}

	await item.update({ 'system.equippedState': state });
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { setEquippedState };
