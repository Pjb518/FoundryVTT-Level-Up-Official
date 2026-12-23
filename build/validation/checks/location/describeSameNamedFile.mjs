import { describeDocumentKind } from '#validation/checks/location/describeDocumentKind.mjs';

const keysIgnoredInComparison = new Set(['_id', '_stats', 'folder', 'sort', 'ownership']);

function toComparableJson(document) {
	return JSON.stringify(document, (key, value) =>
		keysIgnoredInComparison.has(key) ? undefined : value,
	);
}

function describeContentDifference(doc, other) {
	if (toComparableJson(other) === toComparableJson(doc)) {
		return 'content identical apart from _id/_stats';
	}
	if (other?.system?.description === doc.system?.description) {
		return 'same description, other fields differ';
	}
	return 'content differs';
}

export function describeSameNamedFile(doc, { file, doc: other }) {
	const isSameType =
		other?.type === doc.type &&
		(doc.type !== 'feature' || other?.system?.featureType === doc.system?.featureType);
	const kind = describeDocumentKind(other?.type, other?.system?.featureType);
	const typeText = isSameType ? 'same type' : 'different type';
	return `${file} (${kind}, _id "${other?._id}", ${typeText}, ${describeContentDifference(doc, other)})`;
}
