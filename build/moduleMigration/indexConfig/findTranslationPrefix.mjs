export function findTranslationPrefix(text, objectLiteral) {
	const objectText = text.slice(objectLiteral.openIndex, objectLiteral.closeIndex);
	const match = objectText.match(/'(A5E(?:\.\w+)+)\.\w+'/);
	return match ? match[1] : null;
}
