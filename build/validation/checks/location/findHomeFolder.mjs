import { locationRules } from '#validation/checks/location/locationRules.mjs';

const homeFolderByKind = new Map();
for (const [folder, rule] of Object.entries(locationRules)) {
	if (!rule.featureTypes) homeFolderByKind.set(rule.type, folder);
	for (const featureType of rule.featureTypes ?? []) {
		homeFolderByKind.set(`${rule.type}:${featureType}`, folder);
	}
}

export function findHomeFolder(type, featureType) {
	return homeFolderByKind.get(type === 'feature' ? `feature:${featureType}` : type);
}
