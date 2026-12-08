const CHECKED_TYPES = new Set(['Item', 'Actor']);
const EXCLUDED_DIRS = new Set(['monsterFeatures']);
const SOURCE_EXCEPTIONS = new Map([
	['9z7flr4asm95pk3c', 'Expanded Spell List (classFeatures/warlock/archetypes/expandedSpellList)'],
]);

export default function documentSource(doc, ctx) {
	if (!CHECKED_TYPES.has(ctx.packType) || EXCLUDED_DIRS.has(ctx.packDir)) return [];

	const source = doc?.system?.source;
	const label = `${ctx.packType} "${doc?.name}"`;

	if (source === undefined || source === null || source === '') {
		if (SOURCE_EXCEPTIONS.has(doc?._id)) return [];
		return [
			{
				severity: 'error',
				rule: 'source-missing',
				path: 'system.source',
				message: `${label} has no source.`,
				snippet: '',
			},
		];
	}

	if (typeof source !== 'string' || !ctx.productKeys.has(source)) {
		return [
			{
				severity: 'error',
				rule: 'source-unknown',
				path: 'system.source',
				message: `${label} has source ${JSON.stringify(source)}, which is not a product in data.ts.`,
				snippet: '',
			},
		];
	}

	return [];
}
