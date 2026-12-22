const classFeatureTypes = new Set(['class', 'knack']);
const classlessFolders = ['packs/classFeatures/_classless/'];
const classlessExceptions = new Map([
	['izdnt7eqytkwgb1d', 'Ability Score Improvement (shared by every class)'],
]);

function isEmptyClasses(classes) {
	if (classes === undefined || classes === null) return true;
	if (typeof classes === 'string') return classes.trim() === '';
	return Array.isArray(classes) && classes.every((value) => !String(value ?? '').trim());
}

export function checkFeatureClasses(doc, context) {
	if (context.packType !== 'Item' || doc?.type !== 'feature') return [];
	if (classlessFolders.some((folder) => context.file?.startsWith(folder))) return [];
	if (classlessExceptions.has(doc._id)) return [];

	const featureType = doc.system?.featureType;
	if (!classFeatureTypes.has(featureType)) return [];

	const classes = doc.system?.classes;
	if (isEmptyClasses(classes)) {
		const kind = featureType === 'knack' ? 'Knack' : 'Class feature';
		return [
			{
				severity: 'error',
				rule: 'feature-classes-missing',
				path: 'system.classes',
				message: `${kind} "${doc.name}" has no class in system.classes.`,
			},
		];
	}

	if (typeof classes !== 'string') {
		return [
			{
				severity: 'warn',
				rule: 'feature-classes-not-string',
				path: 'system.classes',
				message: `Feature "${doc.name}" has system.classes ${JSON.stringify(classes)}; it should be a string.`,
			},
		];
	}

	return [];
}
