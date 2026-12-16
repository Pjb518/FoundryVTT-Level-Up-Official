
export default function getArmorMods(item: Item.OfType<'object'>) {
	const { armorMods } = CONFIG.A5E;

	return item.system.armorMods.map(
		(property: string) => _loc(armorMods[property]) ?? property,
	) as string[];
}
