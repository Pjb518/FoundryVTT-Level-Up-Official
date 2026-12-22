import { rollDataValue } from '#validation/checks/formulas/rollDataValue.mjs';

export function followRollDataPath(shape, pathParts, prefix) {
	let node = shape;
	let currentPath = prefix;
	for (const part of pathParts) {
		if (node === rollDataValue) return `"${currentPath}" is a value and has no "${part}"`;
		if (!Object.hasOwn(node, part)) {
			return currentPath
				? `"${currentPath}" has no "${part}"`
				: `"${part}" is not in the roll data`;
		}
		node = node[part];
		currentPath = currentPath ? `${currentPath}.${part}` : part;
	}
	if (node !== rollDataValue) return `"${currentPath}" is an object, not a value`;
	return null;
}
