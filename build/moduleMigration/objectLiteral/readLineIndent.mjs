export function readLineIndent(text, index) {
	const lineStart = text.lastIndexOf('\n', index - 1) + 1;
	return text.slice(lineStart).match(/^[ \t]*/)[0];
}
