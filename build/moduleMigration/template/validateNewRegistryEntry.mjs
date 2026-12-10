import { isBlankValue } from '#moduleMigration/template/isBlankValue.mjs';

export function validateNewRegistryEntry(fieldName, entry, existingEntries) {
	if (entry === null || entry === undefined) return [];
	if (isBlankValue(entry.key) || isBlankValue(entry.label)) {
		return [`${fieldName} needs both "key" and "label".`];
	}
	if (!/^[a-z][A-Za-z0-9]*$/.test(entry.key)) return [`${fieldName}.key must be camelCase.`];
	if (entry.key in existingEntries) return [`${fieldName}.key "${entry.key}" already exists.`];
	return [];
}
