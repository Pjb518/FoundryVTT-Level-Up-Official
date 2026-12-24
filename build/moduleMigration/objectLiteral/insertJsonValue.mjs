import { insertObjectEntry } from '#moduleMigration/objectLiteral/insertObjectEntry.mjs';
import { readObjectLiteral } from '#moduleMigration/objectLiteral/readObjectLiteral.mjs';

export function insertJsonValue(text, keyPath, value) {
	let updatedText = text;
	let objectLiteral = readObjectLiteral(updatedText, updatedText.indexOf('{'));

	for (const key of keyPath.slice(0, -1)) {
		let entry = objectLiteral.entries.find((candidate) => candidate.key === key);
		if (!entry) {
			updatedText = insertObjectEntry(updatedText, objectLiteral, key, '{}', { isJson: true });
			objectLiteral = readObjectLiteral(updatedText, objectLiteral.openIndex);
			entry = objectLiteral.entries.find((candidate) => candidate.key === key);
		}
		if (!entry.hasObjectValue)
			throw new Error(`"${keyPath.join('.')}" runs into a non-object value at "${key}".`);
		objectLiteral = readObjectLiteral(updatedText, entry.valueStart);
	}

	const leafKey = keyPath.at(-1);
	const existingEntry = objectLiteral.entries.find((candidate) => candidate.key === leafKey);
	if (existingEntry) {
		const valueText = JSON.stringify(value);
		return `${updatedText.slice(0, existingEntry.valueStart)}${valueText}${updatedText.slice(existingEntry.valueEnd)}`;
	}

	return insertObjectEntry(updatedText, objectLiteral, leafKey, JSON.stringify(value), {
		isJson: true,
	});
}
