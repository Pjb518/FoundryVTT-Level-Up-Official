export default function featureType(doc, ctx) {
	if (ctx.packType !== 'Item' || doc?.type !== 'feature') return [];

	const value = doc.system?.featureType;

	if (value === undefined || value === null || value === '') {
		return [
			{
				severity: 'error',
				rule: 'feature-type-missing',
				path: 'system.featureType',
				message: `Feature "${doc.name}" has no featureType.`,
				snippet: '',
			},
		];
	}

	if (typeof value !== 'string' || !ctx.featureTypeKeys.has(value)) {
		return [
			{
				severity: 'error',
				rule: 'feature-type-unknown',
				path: 'system.featureType',
				message: `Feature "${doc.name}" has featureType ${JSON.stringify(value)}, which is not in featureTypes (src/config.ts).`,
				snippet: '',
			},
		];
	}

	return [];
}
