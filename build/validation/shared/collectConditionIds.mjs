export function collectConditionIds(documentsByPack) {
	const conditions = documentsByPack.get('conditions') ?? [];
	return conditions.flatMap(({ doc }) => doc.statuses?.slice(0, 1) ?? []);
}
