import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';

export function forEachString(value, visitString) {
	if (Array.isArray(value)) {
		for (let index = 0; index < value.length; index += 1) {
			if (typeof value[index] === 'string') value[index] = visitString(value[index]);
			else forEachString(value[index], visitString);
		}
		return;
	}

	if (!isPlainObject(value)) return;

	for (const [key, child] of Object.entries(value)) {
		if (typeof child === 'string') value[key] = visitString(child);
		else forEachString(child, visitString);
	}
}
