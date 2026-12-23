export function describeMissingId(documentId, pack, packName, context) {
	const otherPackFolder = context.packFolderById.get(documentId);
	if (otherPackFolder) {
		return `Id "${documentId}" is not in pack "${packName}"; that document is in "${otherPackFolder}".`;
	}
	if (context.recordedIdsByPack.get(pack.folder)?.has(documentId)) {
		return `Id "${documentId}" is in ids.json for "${pack.folder}", but no document has it (stale entry).`;
	}
	return `Id "${documentId}" not found: no document in pack "${packName}" has it.`;
}
