/** Switches an NPC's sheet between Compact and Full, which the store calls regular. */
import { getSheetView, type SheetView, setSheetView } from '#stores/sheetView.svelte.ts';

function getNpcView(actor: any): SheetView {
	const fallback = game.settings.get('a5e', 'npcSheetView') as SheetView;
	return getSheetView(getViewKey(actor), fallback);
}

/**
 * Switches by the sheet's button.
 *
 * Compact is always locked, so switching to it locks the NPC.
 */
function changeNpcView(actor: any, view: SheetView): void {
	unlockedFromCompact.delete(actor.uuid);
	setSheetView(getViewKey(actor), view);

	if (view === 'compact' && actor.isEditable && !isStoredLocked(actor)) setLock(actor, true);
}

/** Opens Full for a page or an edit that Compact doesn't have. */
function showFull(actor: any): void {
	if (getNpcView(actor) === 'compact') setSheetView(getViewKey(actor), 'regular');
}

/** Unlocks into Full, and returns to Compact on locking if the unlock came from there. */
function toggleNpcLock(actor: any): void {
	if (getNpcView(actor) === 'compact') {
		unlockedFromCompact.add(actor.uuid);
		showFull(actor);
		if (isStoredLocked(actor)) setLock(actor, false);
		return;
	}

	const locking = !isStoredLocked(actor);
	setLock(actor, locking);

	if (!locking) unlockedFromCompact.delete(actor.uuid);
	else if (unlockedFromCompact.delete(actor.uuid)) setSheetView(getViewKey(actor), 'compact');
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Shares one view between all tokens of an NPC. */
function getViewKey(actor: any): string {
	return actor.token?.baseActor?.uuid ?? actor.uuid;
}

function isStoredLocked(actor: any): boolean {
	return actor.getFlag('a5e', 'sheetIsLocked') ?? true;
}

function setLock(actor: any, locked: boolean): void {
	actor.update({ 'flags.a5e.sheetIsLocked': locked });
}

const unlockedFromCompact = new Set<string>();

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { changeNpcView, getNpcView, showFull, toggleNpcLock };
