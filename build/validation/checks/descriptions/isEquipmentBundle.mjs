export function isEquipmentBundle(item) {
	const containedItems = item?.system?.items;
	return item?.system?.objectType === 'container' && Object.keys(containedItems ?? {}).length > 0;
}
