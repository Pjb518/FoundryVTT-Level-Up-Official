export function guessDocumentType(document) {
	if (document?.prototypeToken) return 'Actor';
	if (Array.isArray(document?.pages)) return 'JournalEntry';
	if (Array.isArray(document?.results)) return 'RollTable';
	return 'Item';
}
