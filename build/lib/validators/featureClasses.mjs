const CLASS_FEATURE_TYPES = new Set(['class', 'knack']);

// Folders whose features have no class on purpose.
const CLASSLESS_FOLDERS = ['packs/classFeatures/_classless/'];

// Class features with no class on purpose, keyed by _id.
const CLASSLESS_EXCEPTIONS = new Map([
	['izdnt7eqytkwgb1d', 'Ability Score Improvement (shared by every class)'],
]);

export default function featureClasses(doc, ctx) {
	if (ctx.packType !== 'Item' || doc?.type !== 'feature') return [];
	if (CLASSLESS_FOLDERS.some((folder) => ctx.file?.startsWith(folder))) return [];
	if (CLASSLESS_EXCEPTIONS.has(doc._id)) return [];
	const featureType = doc.system?.featureType;
	if (!CLASS_FEATURE_TYPES.has(featureType)) return [];

	const value = doc.system?.classes;
	const isEmpty =
		value === undefined ||
		value === null ||
		(typeof value === 'string' && value.trim() === '') ||
		(Array.isArray(value) && value.every((v) => !String(v ?? '').trim()));

	if (isEmpty) {
		return [
			{
				severity: 'error',
				rule: 'feature-classes-missing',
				path: 'system.classes',
				message: `${featureType === 'knack' ? 'Knack' : 'Class feature'} "${doc.name}" has no class in system.classes.`,
				snippet: '',
			},
		];
	}

	if (typeof value !== 'string') {
		return [
			{
				severity: 'warn',
				rule: 'feature-classes-not-string',
				path: 'system.classes',
				message: `Feature "${doc.name}" has system.classes ${JSON.stringify(value)}; it should be a string.`,
				snippet: '',
			},
		];
	}

	return [];
}
