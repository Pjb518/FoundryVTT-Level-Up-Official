import { descriptionKeys } from '#validation/checks/descriptions/descriptionKeys.mjs';

function joinPath(parentPath, key) {
	if (typeof key === 'number') return `${parentPath}[${key}]`;
	return parentPath ? `${parentPath}.${key}` : key;
}

export function* listDescriptionFields(value, valuePath = '', isUnderDescription = false) {
	if (!value || typeof value !== 'object') return;
	const entries = Array.isArray(value) ? [...value.entries()] : Object.entries(value);

	for (const [key, child] of entries) {
		const childPath = joinPath(valuePath, key);
		const isDescription = isUnderDescription || descriptionKeys.has(key);
		if (typeof child === 'string') {
			if (isDescription) yield { owner: value, key, path: childPath, text: child };
		} else {
			yield* listDescriptionFields(child, childPath, isDescription);
		}
	}
}
