/** Gets the weight of the whole stack, including what a container holds. */
function getStackWeight(item: any): number {
	const { quantity, objectType } = item.system;
	const weight = objectType === 'container' ? item.weight : item.weight * (quantity ?? 1);

	return Math.round(weight * 100) / 100;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getStackWeight };
