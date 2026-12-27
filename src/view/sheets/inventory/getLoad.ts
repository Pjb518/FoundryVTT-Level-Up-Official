import { calculateInventoryWeight } from '#utils/calculateInventoryWeight.ts';

/** Gathers what a creature carries against its limits. */
function getLoad(actor: any): Load {
	const system = actor.system;
	const objects: any[] = [...actor.items].filter((item: any) => item.type === 'object');
	const carried = objects.filter((item) => item.system.equippedState);

	const { ability = 'str', bulkyBonus = 0 } = actor.carryingCapacity ?? {};
	const supply = system.supply ?? 0;
	const freeLimit = system.abilities[ability]?.value ?? 0;

	// Skips worn armor, which isn't bulky.
	const bulky = carried.filter((item) => {
		const { objectType, equippedState } = item.system;
		const worn = equippedState === CONFIG.A5E.EQUIPPED_STATES.EQUIPPED;

		return item.system.bulky && !(objectType === 'armor' && worn);
	}).length;

	const weight = Math.round(calculateInventoryWeight(actor) * 10) / 10;
	const capacity = Math.round((system.attributes.carryingCapacity?.value ?? 0) * 10) / 10;

	return {
		weight,
		capacity,
		encumbered: weight > 0 && weight >= capacity,
		attunement: system.attributes.attunement ?? null,
		supply,
		supplyInObjects: carried
			.filter((item) => item.system.supply)
			.reduce((sum, item) => sum + (item.system.quantity ?? 1), 0),
		freeSupply: Math.min(supply, freeLimit),
		extraSupply: Math.max(supply - freeLimit, 0),
		bulky,
		bulkyLimit: (supply ? 1 : 2) + Math.max(system.abilities[ability]?.mod ?? 0, 0) + bulkyBonus,
		implants: carried.filter((item) => item.system.implant).length,
		implantLimit: system.attributes.prof ?? 0,
	};
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Load {
	weight: number;
	capacity: number;
	encumbered: boolean;
	attunement: { current: number; max: number } | null;
	supply: number;
	supplyInObjects: number;
	freeSupply: number;
	extraSupply: number;
	bulky: number;
	bulkyLimit: number;
	implants: number;
	implantLimit: number;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getLoad, type Load };
