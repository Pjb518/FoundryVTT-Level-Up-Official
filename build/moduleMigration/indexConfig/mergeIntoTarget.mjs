import { isPlainObject } from '#moduleMigration/shared/isPlainObject.mjs';

export function mergeIntoTarget(target, source) {
	for (const [key, value] of Object.entries(source ?? {})) {
		if (isPlainObject(value) && isPlainObject(target[key])) mergeIntoTarget(target[key], value);
		else target[key] = value;
	}
	return target;
}
