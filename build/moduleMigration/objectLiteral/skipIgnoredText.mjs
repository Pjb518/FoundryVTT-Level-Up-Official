export function skipIgnoredText(text, index) {
	let position = index;
	while (position < text.length) {
		if (/\s/.test(text[position])) {
			position += 1;
		} else if (text.startsWith('//', position)) {
			const lineEnd = text.indexOf('\n', position);
			position = lineEnd === -1 ? text.length : lineEnd + 1;
		} else if (text.startsWith('/*', position)) {
			const commentEnd = text.indexOf('*/', position + 2);
			position = commentEnd === -1 ? text.length : commentEnd + 2;
		} else {
			break;
		}
	}
	return position;
}
