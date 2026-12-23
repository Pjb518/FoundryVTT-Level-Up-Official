import { spellLinkPattern } from '#validation/checks/spells/spellLinkPattern.mjs';

const openingTagPattern = /<(em|i)(\s[^>]*)?>/g;

function findLastOpeningTag(text, beforeIndex) {
	let lastTag = null;
	for (const match of text.slice(0, beforeIndex).matchAll(openingTagPattern)) {
		lastTag = { tagName: match[1], start: match.index, end: match.index + match[0].length };
	}
	return lastTag;
}

function isOnlyDecoration(text) {
	return (
		text
			.replace(spellLinkPattern, '')
			.replace(/<\/?span[^>]*>/g, '')
			.replace(/&nbsp;/g, ' ')
			.replace(/\b(and|or)\b/g, '')
			.replace(/[\s.,;:]/g, '') === ''
	);
}

export function findItalicWrapper(text, linkStart, linkEnd) {
	const openingTag = findLastOpeningTag(text, linkStart);
	if (!openingTag) return null;

	const closingTag = `</${openingTag.tagName}>`;
	const closingBeforeLink = text.indexOf(closingTag, openingTag.end);
	if (closingBeforeLink !== -1 && closingBeforeLink < linkStart) return null;

	const closingStart = text.indexOf(closingTag, linkEnd);
	if (closingStart === -1) return null;

	return {
		openingStart: openingTag.start,
		openingEnd: openingTag.end,
		closingStart,
		closingEnd: closingStart + closingTag.length,
		canUnwrap: isOnlyDecoration(text.slice(openingTag.end, closingStart)),
	};
}
