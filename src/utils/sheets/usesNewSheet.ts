/** Says whether the actor opens with the reworked sheet, so the old NPC sheet's behavior stays as it was. */
function usesNewSheet(actor: any): boolean {
	return !!actor?._getSheetClass?.()?.isNewSheet;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { usesNewSheet };
