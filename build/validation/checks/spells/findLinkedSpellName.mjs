export function findLinkedSpellName(spellId, context) {
	const packFolder = context.packFolderById.get(spellId);
	return context.documentsByIdByPack.get(packFolder)?.get(spellId)?.name;
}
