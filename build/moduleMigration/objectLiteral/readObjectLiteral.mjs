import { findValueEnd } from '#moduleMigration/objectLiteral/findValueEnd.mjs';
import { skipIgnoredText } from '#moduleMigration/objectLiteral/skipIgnoredText.mjs';

const SHORTHAND_PATTERN = /^([A-Za-z_$][\w$]*)(?=\s*(?:,|\}|\/\/|\/\*))/;
const KEY_PATTERN = /^(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|([A-Za-z_$][\w$]*|\d+))\s*:/;

export function readObjectLiteral(text, openIndex) {
	const entries = [];
	let position = skipIgnoredText(text, openIndex + 1);

	while (position < text.length && text[position] !== '}') {
		const upcomingText = text.slice(position, position + 300);
		const shorthandMatch = upcomingText.match(SHORTHAND_PATTERN);
		if (shorthandMatch) {
			const valueEnd = position + shorthandMatch[1].length;
			const separatorIndex = skipIgnoredText(text, valueEnd);
			entries.push({
				key: shorthandMatch[1],
				lineStart: text.lastIndexOf('\n', position) + 1,
				valueStart: position,
				valueEnd,
				hasTrailingComma: text[separatorIndex] === ',',
				hasObjectValue: false,
			});
			position = skipIgnoredText(
				text,
				text[separatorIndex] === ',' ? separatorIndex + 1 : separatorIndex,
			);
			continue;
		}

		const keyMatch = upcomingText.match(KEY_PATTERN);
		if (!keyMatch) {
			throw new Error(
				`Unexpected text in object literal near: ${text.slice(position, position + 40)}`,
			);
		}

		const key = keyMatch[1] ?? keyMatch[2] ?? keyMatch[3];
		const valueStart = skipIgnoredText(text, position + keyMatch[0].length);
		const { separatorIndex, codeEnd: valueEnd } = findValueEnd(text, valueStart);

		entries.push({
			key,
			lineStart: text.lastIndexOf('\n', position) + 1,
			valueStart,
			valueEnd,
			hasTrailingComma: text[separatorIndex] === ',',
			hasObjectValue: text[valueStart] === '{',
		});

		position = text[separatorIndex] === ',' ? separatorIndex + 1 : separatorIndex;
		position = skipIgnoredText(text, position);
	}

	return { openIndex, closeIndex: position, entries };
}
