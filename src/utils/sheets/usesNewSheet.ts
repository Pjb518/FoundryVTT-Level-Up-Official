/** Says whether an NPC opens with the reworked sheet, so the old NPC sheet's behavior stays as it was. */
function isNewSheetNpc(actor: any): boolean {
	return actor?.type === 'npc' && !!actor._getSheetClass?.()?.isNewSheet;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isNewSheetNpc };
