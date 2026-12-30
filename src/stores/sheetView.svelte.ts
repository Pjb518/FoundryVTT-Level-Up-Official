/**
 * Remembers which view of an actor's sheet a player sees, and the combat that view was last set for.
 *
 * It is kept in the player's browser, so a view chosen by hand survives a reload.
 */
function getSheetView(actorUuid: string, fallback: SheetView = 'regular'): SheetView {
	return load(actorUuid, fallback).view;
}

function setSheetView(actorUuid: string, view: SheetView): void {
	save(actorUuid, { ...load(actorUuid), view });
}

/**
 * Takes the actor's current combat and switches the view if the combat started or ended.
 *
 * Returns whether the sheet switched to combat, which also calls for the Core page.
 */
function followCombat(actorUuid: string, combatId: string | null): boolean {
	const stored = load(actorUuid);
	if (stored.combatId === combatId) return false;

	const isAutomatic = game.settings.get('a5e', 'switchViewsAutomatically') as boolean;
	const automatic: SheetView = combatId ? 'combat' : 'regular';

	save(actorUuid, { combatId, view: isAutomatic ? automatic : stored.view });

	return isAutomatic && !!combatId;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getStorageKey(actorUuid: string): string {
	return `a5e.sheetView.${game.user?.id}.${actorUuid}`;
}

function load(actorUuid: string, view: SheetView = 'regular'): Stored {
	if (views[actorUuid]) return views[actorUuid];

	const fallback: Stored = { combatId: null, view };

	try {
		const stored = JSON.parse(localStorage.getItem(getStorageKey(actorUuid)) ?? 'null');
		return stored?.view ? stored : fallback;
	} catch {
		return fallback;
	}
}

function save(actorUuid: string, next: Stored): void {
	views[actorUuid] = next;
	localStorage.setItem(getStorageKey(actorUuid), JSON.stringify(next));
}

/** Holds what changed this session, the rest is read from the browser. */
const views: Record<string, Stored> = $state({});

// ----------------------------------------------
// Types
// ----------------------------------------------
/** Characters switch between regular and combat, NPCs between compact and regular, their Full view. */
type SheetView = 'regular' | 'combat' | 'compact';

type Stored = { combatId: string | null; view: SheetView };

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { followCombat, getSheetView, setSheetView };
export type { SheetView };
