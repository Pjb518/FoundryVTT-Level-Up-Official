import { formatObjectKey } from '#moduleMigration/objectLiteral/formatObjectKey.mjs';
import { isSortedAlphabetically } from '#moduleMigration/objectLiteral/isSortedAlphabetically.mjs';
import { readLineIndent } from '#moduleMigration/objectLiteral/readLineIndent.mjs';

export function insertObjectEntry(text, objectLiteral, key, valueText, { isJson = false } = {}) {
	const { entries, openIndex, closeIndex } = objectLiteral;
	const closingIndent = readLineIndent(text, openIndex);
	const entryIndent = entries.length
		? readLineIndent(text, entries[0].lineStart)
		: `${closingIndent}\t`;
	const formattedKey = formatObjectKey(key, isJson);
	const entryText =
		valueText === null
			? `${entryIndent}${formattedKey}`
			: `${entryIndent}${formattedKey}: ${valueText.replaceAll('\n', `\n${entryIndent}`)}`;

	if (entries.length === 0) {
		return `${text.slice(0, openIndex + 1)}\n${entryText}${isJson ? '' : ','}\n${closingIndent}${text.slice(closeIndex)}`;
	}

	const keys = entries.map((entry) => entry.key);
	const nextEntry = isSortedAlphabetically(keys)
		? entries.find((entry) => entry.key.localeCompare(key, 'en', { sensitivity: 'base' }) > 0)
		: undefined;

	if (nextEntry) {
		return `${text.slice(0, nextEntry.lineStart)}${entryText},\n${text.slice(nextEntry.lineStart)}`;
	}

	const lastEntry = entries.at(-1);
	const { hasTrailingComma } = lastEntry;
	const insertIndex = hasTrailingComma
		? text.indexOf(',', lastEntry.valueEnd) + 1
		: lastEntry.valueEnd;
	const separator = hasTrailingComma ? '' : ',';
	const trailingComma = hasTrailingComma ? ',' : '';

	return `${text.slice(0, insertIndex)}${separator}\n${entryText}${trailingComma}${text.slice(insertIndex)}`;
}
