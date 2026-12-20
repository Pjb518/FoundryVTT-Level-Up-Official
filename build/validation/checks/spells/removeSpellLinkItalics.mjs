import { findItalicWrapper } from '#validation/checks/spells/findItalicWrapper.mjs';
import { spellLinkPattern } from '#validation/checks/spells/spellLinkPattern.mjs';

function unwrap(text, wrapper) {
	return (
		text.slice(0, wrapper.openingStart) +
		text.slice(wrapper.openingEnd, wrapper.closingStart) +
		text.slice(wrapper.closingEnd)
	);
}

export function removeSpellLinkItalics(text, report) {
	const wrappersToRemove = new Map();

	for (const match of text.matchAll(spellLinkPattern)) {
		const wrapper = findItalicWrapper(text, match.index, match.index + match[0].length);
		if (!wrapper) continue;
		const wrappedText = text.slice(wrapper.openingStart, wrapper.closingEnd);
		if (!wrapper.canUnwrap) {
			report(
				'warn',
				'spell-link-italic',
				'Spell link sits inside italic text mixed with other words; remove the italics by hand.',
				wrappedText,
			);
			continue;
		}
		if (wrappersToRemove.has(wrapper.openingStart)) continue;
		wrappersToRemove.set(wrapper.openingStart, wrapper);
		report('fixed', 'spell-link-italic', 'Removed the italics around a spell link.', wrappedText);
	}

	const wrappersFromLast = [...wrappersToRemove.values()].sort(
		(first, second) => second.openingStart - first.openingStart,
	);
	return wrappersFromLast.reduce(unwrap, text);
}
