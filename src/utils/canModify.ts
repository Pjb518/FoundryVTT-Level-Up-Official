/**
 * Says whether the user may change the document. Owners may not while its compendium is locked.
 */
function canModify(document: any): boolean {
	if (!document.isOwner) return false;

	return !(document.pack && game.packs.get(document.pack)?.locked);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { canModify };
