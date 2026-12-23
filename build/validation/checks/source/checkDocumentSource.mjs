const checkedPackTypes = new Set(['Item', 'Actor']);
const excludedPackFolders = new Set(['monsterFeatures']);
const sourceExceptions = new Map([
	['9z7flr4asm95pk3c', 'Expanded Spell List (classFeatures/warlock/archetypes/expandedSpellList)'],
]);

export function checkDocumentSource(doc, context) {
	if (!checkedPackTypes.has(context.packType) || excludedPackFolders.has(context.packFolder)) {
		return [];
	}

	const source = doc?.system?.source;
	const label = `${context.packType} "${doc?.name}"`;

	if (source === undefined || source === null || source === '') {
		if (sourceExceptions.has(doc?._id)) return [];
		return [
			{
				severity: 'error',
				rule: 'source-missing',
				path: 'system.source',
				message: `${label} has no source.`,
			},
		];
	}

	if (typeof source !== 'string' || !context.productKeys.has(source)) {
		return [
			{
				severity: 'error',
				rule: 'source-unknown',
				path: 'system.source',
				message: `${label} has source ${JSON.stringify(source)}, which is not a product in data.ts.`,
			},
		];
	}

	return [];
}
