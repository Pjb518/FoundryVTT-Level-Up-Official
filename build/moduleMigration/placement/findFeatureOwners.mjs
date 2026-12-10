import { collectGrantedUuids } from '#moduleMigration/placement/collectGrantedUuids.mjs';

export function findFeatureOwners(moduleDocuments, resolveModuleUuid) {
	const ownersByUuid = new Map();
	const owners = moduleDocuments.filter(
		({ documentType, document }) =>
			documentType === 'Item' && (document.type === 'archetype' || document.type === 'class'),
	);

	for (const owner of owners) {
		const queue = [owner];
		while (queue.length) {
			const current = queue.shift();
			for (const grantedUuid of collectGrantedUuids(current.document)) {
				const grantedDocument = resolveModuleUuid(grantedUuid);
				if (!grantedDocument || ownersByUuid.has(grantedDocument.moduleUuid)) continue;
				if (grantedDocument.document.type !== 'feature') continue;

				ownersByUuid.set(grantedDocument.moduleUuid, owner);
				queue.push(grantedDocument);
			}
		}
	}

	return ownersByUuid;
}
