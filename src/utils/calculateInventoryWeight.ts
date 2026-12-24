export function calculateInventoryWeight(actor: Actor) {
	const { EQUIPPED_STATES } = CONFIG.A5E;
	const actorData = actor.system;
	const items = actor.items.map((i) => i);

	const isVehicle = actor.type === 'vehicle';

	const totalItemWeight = items.reduce((acc, curr) => {
		// Contained items never count here
		if (curr.system.containerId) return acc;

		const { equippedState } = curr.system;
		const equipped =
			equippedState === EQUIPPED_STATES.EQUIPPED || equippedState === EQUIPPED_STATES.CARRIED;

		if (!equipped) return acc;

		const { quantity } = curr.system;
		const itemWeight = parseFloat(String(curr.weight || 0)) || 0;

		return acc + (quantity ? itemWeight * quantity : itemWeight);
	}, 0);

	const coinWeight = Object.values(actorData.currency as Record<string, number>).reduce(
		(acc, curr) => acc + Number(curr),
		0,
	);

	const { carryingCapacity } = actor as unknown as Creature;
	const carryAbility = carryingCapacity?.ability ?? 'str';

	const abilityValue = actorData.abilities?.[carryAbility]?.value ?? 0;

	const excessSupplyWeight = isVehicle
		? 0
		: 2 * Math.abs(Math.min(abilityValue - (actorData.supply ?? 0), 0));

	const trackCurrencyWeight =
		actor.flags?.a5e?.trackCurrencyWeight ?? game.settings.get('a5e', 'currencyWeight');

	return trackCurrencyWeight
		? totalItemWeight + excessSupplyWeight + coinWeight * 0.02
		: totalItemWeight + excessSupplyWeight;
}
