const lowercaseTitleWords = new Set([
	'a',
	'an',
	'and',
	'as',
	'at',
	'by',
	'for',
	'from',
	'in',
	'into',
	'of',
	'on',
	'or',
	'the',
	'to',
	'with',
]);

function capitalizeWord(word, index) {
	if (index > 0 && lowercaseTitleWords.has(word.toLowerCase())) return word;
	return word.charAt(0).toUpperCase() + word.slice(1);
}

export function formatSpellLinkLabel(label, spellName) {
	if (spellName && label.trim().toLowerCase() === spellName.toLowerCase()) return spellName;
	return label
		.split(/(\s+)/)
		.map((part, index) => (/\s/.test(part) ? part : capitalizeWord(part, index / 2)))
		.join('');
}
