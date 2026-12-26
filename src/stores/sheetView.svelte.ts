/**
 * Remembers which view of an actor's sheet a player sees, and the fight that view was last set for.
 *
 * It is kept in the player's browser, so a view chosen by hand survives a reload.
 */
function getSheetView(actorUuid: string): SheetView {
	return load(actorUuid).view;
}

function setSheetView(actorUuid: string, view: SheetView): void {
	save(actorUuid, { ...load(actorUuid), view });
}

/**
 * Takes the actor's current fight and switches the view if the fight started or ended.
 *
 * Returns whether the sheet switched to combat, which also calls for the Core page.
 */
function followFight(actorUuid: string, fightId: string | null): boolean {
	const stored = load(actorUuid);
	if (stored.fight === fightId) return false;

	const isAutomatic = game.settings.get('a5e', 'switchViewsAutomatically') as boolean;
	const automatic: SheetView = fightId ? 'combat' : 'regular';

	save(actorUuid, { fight: fightId, view: isAutomatic ? automatic : stored.view });

	return isAutomatic && !!fightId;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getStorageKey(actorUuid: string): string {
	return `a5e.sheetView.${game.user?.id}.${actorUuid}`;
}

function load(actorUuid: string): Stored {
	if (views[actorUuid]) return views[actorUuid];

	const fallback: Stored = { fight: null, view: 'regular' };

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
type SheetView = 'regular' | 'combat';

type Stored = { fight: string | null; view: SheetView };

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { followFight, getSheetView, setSheetView };
export type { SheetView };
