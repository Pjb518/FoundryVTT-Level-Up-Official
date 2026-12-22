export function checkFeatureType(doc, context) {
	if (context.packType !== 'Item' || doc?.type !== 'feature') return [];

	const featureType = doc.system?.featureType;

	if (featureType === undefined || featureType === null || featureType === '') {
		return [
			{
				severity: 'error',
				rule: 'feature-type-missing',
				path: 'system.featureType',
				message: `Feature "${doc.name}" has no featureType.`,
			},
		];
	}

	if (typeof featureType !== 'string' || !context.featureTypeKeys.has(featureType)) {
		return [
			{
				severity: 'error',
				rule: 'feature-type-unknown',
				path: 'system.featureType',
				message: `Feature "${doc.name}" has featureType ${JSON.stringify(featureType)}, which is not in featureTypes (src/config.ts).`,
			},
		];
	}

	return [];
}
