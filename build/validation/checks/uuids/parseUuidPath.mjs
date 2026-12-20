import { systemId } from '#validation/checks/uuids/systemId.mjs';

const documentTypes = new Set([
	'Actor',
	'Adventure',
	'Cards',
	'Item',
	'JournalEntry',
	'Macro',
	'Playlist',
	'RollTable',
	'Scene',
]);

function malformed(message) {
	return { finding: { severity: 'error', rule: 'uuid-malformed', message } };
}

export function parseUuidPath(uuid, pathParts, pack, packName) {
	if (pathParts.length === 1) {
		return {
			documentId: pathParts[0],
			embeddedParts: [],
			warning: {
				severity: 'warn',
				rule: 'uuid-legacy-short-form',
				message: `Legacy short-form uuid without document type; use Compendium.${systemId}.${packName}.${pack.type}.${pathParts[0]}.`,
			},
		};
	}

	const [documentType, documentId, ...embeddedPath] = pathParts;
	if (!documentTypes.has(documentType)) {
		return malformed(`Unknown document type "${documentType}" in uuid "${uuid}".`);
	}
	if (documentType !== pack.type) {
		return {
			finding: {
				severity: 'error',
				rule: 'uuid-doctype-mismatch',
				message: `Document type "${documentType}" does not match pack "${packName}" type "${pack.type}".`,
			},
		};
	}
	if (!documentId) return malformed(`Missing document id in uuid "${uuid}".`);
	if (embeddedPath.length % 2 !== 0) {
		return malformed(`Embedded part of uuid "${uuid}" must be <Type>.<id> pairs.`);
	}

	const embeddedParts = [];
	for (let index = 0; index < embeddedPath.length; index += 2) {
		embeddedParts.push([embeddedPath[index], embeddedPath[index + 1]]);
	}
	return { documentId, embeddedParts };
}
