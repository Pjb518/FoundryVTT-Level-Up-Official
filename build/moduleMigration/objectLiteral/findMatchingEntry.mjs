export function findMatchingEntry(objectLiteral, segments) {
	for (let segmentCount = segments.length - 1; segmentCount >= 1; segmentCount -= 1) {
		const candidateKey = segments.slice(0, segmentCount).join('.');
		const entry = objectLiteral.entries.find((candidate) => candidate.key === candidateKey);
		if (entry) return { entry, segmentCount };
	}
	return null;
}
