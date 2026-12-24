import { skipIgnoredText } from '#moduleMigration/objectLiteral/skipIgnoredText.mjs';

const OPENING_BRACKETS = new Set(['{', '[', '(']);
const CLOSING_BRACKETS = new Set(['}', ']', ')']);
const QUOTES = new Set(["'", '"', '`']);

export function findValueEnd(text, valueStart) {
	let depth = 0;
	let position = valueStart;
	let codeEnd = valueStart;

	while (position < text.length) {
		const character = text[position];

		if (
			/\s/.test(character) ||
			text.startsWith('//', position) ||
			text.startsWith('/*', position)
		) {
			position = skipIgnoredText(text, position);
			continue;
		}

		if (QUOTES.has(character)) {
			position += 1;
			while (position < text.length && text[position] !== character) {
				position += text[position] === '\\' ? 2 : 1;
			}
		} else if (OPENING_BRACKETS.has(character)) {
			depth += 1;
		} else if (CLOSING_BRACKETS.has(character)) {
			if (depth === 0) return { separatorIndex: position, codeEnd };
			depth -= 1;
		} else if (character === ',' && depth === 0) {
			return { separatorIndex: position, codeEnd };
		}

		position += 1;
		codeEnd = position;
	}

	return { separatorIndex: position, codeEnd };
}
