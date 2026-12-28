import { isTurnCost, type TurnCost } from '#utils/spentMarks.ts';
import { isReadySpell } from '#view/sheets/character/pages/getSpellList.ts';

/**
 * Lists what the turn board holds, favorites first.
 *
 * With `all` it also holds everything else that has an Action, apart from interactions and
 * spells that are not on hand.
 * Journey and downtime activities never show, and neither do hidden items on a locked sheet.
 */
function getBoardItems(items: any[], { all, isLocked }: { all: boolean; isLocked: boolean }) {
	const shown = items
		.filter((item) => !item.system.hidden || !isLocked)
		.filter((item) => !isLongActivity(item))
		.sort((a, b) => a.sort - b.sort);

	const favorites = shown.filter((item) => item.reactive.system.favorite === true);
	if (!all) return favorites;

	const rest = shown.filter(
		(item) =>
			item.reactive.system.favorite !== true &&
			item.type !== 'interaction' &&
			(item.type !== 'spell' || isSpellOnHand(item.reactive)) &&
			item.reactive.actions?.count,
	);

	return [...favorites, ...rest];
}

/** Sorts items into the column of their first Action with a turn cost, or into Other. */
function getBoardColumns(items: any[]): BoardColumns {
	const columns: BoardColumns = { action: [], bonusAction: [], reaction: [], other: [] };

	for (const item of items) {
		const costs = [...(item.reactive.actions?.values() ?? [])].map(
			(action: any) => action.activation?.type,
		);

		columns[costs.find(isTurnCost) ?? 'other'].push(item);
	}

	return columns;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
/** Says whether a spell is prepared, innate, a ritual, at will or a cantrip. */
function isSpellOnHand(spell: any): boolean {
	return isReadySpell(spell) || spell.system.ritual || spell.system.atWill;
}

function isLongActivity(item: any): boolean {
	return (
		item.type === 'interaction' && ['journey', 'downtime'].includes(item.system.interactionType)
	);
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type BoardColumns = Record<TurnCost | 'other', any[]>;

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getBoardColumns, getBoardItems };
