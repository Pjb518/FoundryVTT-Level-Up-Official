export function findClosingBracket(text, openIndex, openBracket, closeBracket) {
	let depth = 0;
	for (let index = openIndex; index < text.length; index += 1) {
		const character = text[index];
		if (character === openBracket) depth += 1;
		else if (character === closeBracket) {
			depth -= 1;
			if (depth === 0) return index;
		}
	}
	return -1;
}
