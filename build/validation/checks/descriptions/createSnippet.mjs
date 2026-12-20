export function createSnippet(text, start, end) {
	const from = Math.max(0, start - 20);
	const to = Math.min(text.length, Math.max(end, start + 1) + 20);
	let snippet = text.slice(from, to).replace(/\s+/g, ' ');
	if (from > 0) snippet = `…${snippet}`;
	if (to < text.length) snippet = `${snippet}…`;
	return snippet.length > 200 ? `${snippet.slice(0, 199)}…` : snippet;
}
