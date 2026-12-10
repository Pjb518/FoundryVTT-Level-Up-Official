import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';

export function collectGrantedUuids(document) {
	const grantedUuids = new Set();

	const visit = (value) => {
		if (Array.isArray(value)) value.forEach(visit);
		if (!isPlainObject(value)) return;
		for (const [key, child] of Object.entries(value)) {
			if (key === 'uuid' && typeof child === 'string') grantedUuids.add(child);
			else visit(child);
		}
	};

	visit(document.system?.grants);
	return [...grantedUuids];
}
