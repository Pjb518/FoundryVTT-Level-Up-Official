
export default function getSiegeLabel(item: Item.OfType<'object'>) {
	const { siege, weaponProperties } = item.system;
	if (!siege || !weaponProperties?.includes('siege')) return '';

	const size = _loc(CONFIG.A5E.actorSizes[siege.size as 'lg'] ?? siege.size);
	return `${size}, ${_loc('A5E.weapons.siege.ac')} ${siege.ac}, ${_loc('A5E.weapons.siege.hp')} ${siege.hp}`;
}
