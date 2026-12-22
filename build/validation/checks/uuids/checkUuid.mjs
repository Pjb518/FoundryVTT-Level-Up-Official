import { describeMissingId } from '#validation/checks/uuids/describeMissingId.mjs';
import { findEmbeddedDocument } from '#validation/checks/uuids/findEmbeddedDocument.mjs';
import { parseUuidPath } from '#validation/checks/uuids/parseUuidPath.mjs';
import { systemId } from '#validation/checks/uuids/systemId.mjs';

export function checkUuid(rawUuid, context) {
	const findings = [];
	const uuid = rawUuid.split('#')[0].trim();

	if (!uuid) {
		findings.push({ severity: 'error', rule: 'uuid-empty', message: 'Empty uuid.' });
		return findings;
	}

	const [prefix, scope, packName, ...pathParts] = uuid.split('.');
	if (prefix !== 'Compendium') {
		findings.push({
			severity: 'error',
			rule: 'uuid-world-document',
			message: `Link targets a world document (${uuid}); pack content must link to compendium documents.`,
		});
		return findings;
	}
	if (!scope || !packName || pathParts.length === 0) {
		findings.push({
			severity: 'error',
			rule: 'uuid-malformed',
			message: `Malformed uuid "${uuid}".`,
		});
		return findings;
	}
	if (context.externalPackageIds.has(scope)) return findings;
	if (scope !== systemId) {
		findings.push({
			severity: 'warn',
			rule: 'uuid-external',
			message: `Link to external package "${scope}" (${packName}) cannot be verified.`,
		});
		return findings;
	}

	const pack = context.packInfoByName.get(packName);
	if (!pack) {
		findings.push({
			severity: 'error',
			rule: 'uuid-unknown-pack',
			message: `Pack "${systemId}.${packName}" is not defined in system.json.`,
		});
		return findings;
	}

	const parsedPath = parseUuidPath(uuid, pathParts, pack, packName);
	if (parsedPath.finding) return [parsedPath.finding];
	if (parsedPath.warning) findings.push(parsedPath.warning);

	const { documentId, embeddedParts } = parsedPath;
	if (!context.idsByPack.get(pack.folder)?.has(documentId)) {
		findings.push({
			severity: 'error',
			rule: 'uuid-id-not-found',
			message: describeMissingId(documentId, pack, packName, context),
		});
		return findings;
	}

	const parentDocument = context.documentsByIdByPack.get(pack.folder)?.get(documentId);
	const embedded = findEmbeddedDocument(parentDocument, embeddedParts, { uuid, pack, documentId });
	if (embedded.finding) {
		findings.push(embedded.finding);
		return findings;
	}

	findings.target = { pack, doc: embedded.document };
	return findings;
}
