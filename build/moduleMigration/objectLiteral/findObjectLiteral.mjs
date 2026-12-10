import { readObjectLiteral } from '#moduleMigration/objectLiteral/readObjectLiteral.mjs';

export function findObjectLiteral(text, rootOpenIndex, keyPath) {
	let objectLiteral = readObjectLiteral(text, rootOpenIndex);

	for (const key of keyPath) {
		const entry = objectLiteral.entries.find((candidate) => candidate.key === key);
		if (!entry?.hasObjectValue) return null;
		objectLiteral = readObjectLiteral(text, entry.valueStart);
	}

	return objectLiteral;
}
