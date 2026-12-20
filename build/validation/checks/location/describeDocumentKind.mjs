export function describeDocumentKind(type, featureType) {
	const kind = type === 'feature' ? `${featureType || 'untyped'} feature` : type;
	return `${/^[aeiou]/i.test(kind) ? 'an' : 'a'} ${kind}`;
}
