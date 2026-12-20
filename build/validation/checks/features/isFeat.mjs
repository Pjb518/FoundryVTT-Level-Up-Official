export function isFeat(item) {
	return item?.type === 'feature' && item.system?.featureType === 'feat';
}
