import { findMatchingEntry } from '#moduleMigration/objectLiteral/findMatchingEntry.mjs';
import { insertObjectEntry } from '#moduleMigration/objectLiteral/insertObjectEntry.mjs';
import { readObjectLiteral } from '#moduleMigration/objectLiteral/readObjectLiteral.mjs';

export function insertTranslation(text, translationKey, label) {
	let objectLiteral = readObjectLiteral(text, text.indexOf('{'));
	let remainingSegments = translationKey.split('.');

	while (remainingSegments.length > 1) {
		const match = findMatchingEntry(objectLiteral, remainingSegments);
		if (!match?.entry.hasObjectValue) return { text, status: 'missingParent' };

		remainingSegments = remainingSegments.slice(match.segmentCount);
		objectLiteral = readObjectLiteral(text, match.entry.valueStart);
	}

	const leafKey = remainingSegments[0];
	if (objectLiteral.entries.some((entry) => entry.key === leafKey)) {
		return { text, status: 'alreadyPresent' };
	}

	const updatedText = insertObjectEntry(text, objectLiteral, leafKey, JSON.stringify(label), {
		isJson: true,
	});
	return { text: updatedText, status: 'added' };
}
