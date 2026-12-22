export function hasActivePoolFilter(filters) {
	return Object.values(filters ?? {}).some(
		(filter) => (filter?.inclusive?.length ?? 0) > 0 || (filter?.exclusive?.length ?? 0) > 0,
	);
}
