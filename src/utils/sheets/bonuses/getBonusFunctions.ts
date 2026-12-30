/** Lists what a user may do with a Bonus, as the groups of its menu. */
import { deleteWithConfirmation } from '#utils/deleteWithConfirmation.ts';
import type { RowCommand, RowGroup } from '#utils/sheets/rows/getRowFunctions.ts';
import {
	command,
	configureCommand,
	deleteCommand,
	duplicateCommand,
} from '#utils/sheets/rows/rowCommands.ts';

import type { Bonus } from './getBonusList.ts';

function getBonusFunctions(
	actor: any,
	bonus: Bonus,
	{ canChange, editing, goTo }: Options,
): RowGroup[] {
	if (!actor.isOwner) return [];

	const { type, id, name, item, effect, fromEffect } = bonus;
	const change = canChange && editing;
	const commands: RowCommand[] = [];
	if (change && !fromEffect) {
		commands.push(configureCommand(() => actor.configureBonus(id, type)));
	}

	const source = effect ?? item;
	if (source) {
		const label = _loc('A5E.bonusesPage.goTo', { name: source.name });
		commands.push(command('goTo', 'fa-arrow-right', label, () => goTo(source)));
	}

	if (change) {
		commands.push(duplicateCommand(() => actor.duplicateBonus(id, type)));
	}

	// Leaves out deleting, as an item or Effect decides whether its Bonus exists.
	if (change && !fromEffect && !item) {
		const remove = () => actor.deleteBonus(id, type);
		commands.push(
			deleteCommand(() => deleteWithConfirmation({ name, type: 'Bonus', delete: remove })),
		);
	}

	return commands.length ? [{ commands }] : [];
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Options {
	/** Says whether the user owns the actor and the sheet can be edited. */
	canChange: boolean;
	/** Says whether the sheet is unlocked. */
	editing: boolean;
	goTo: (source: any) => unknown;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getBonusFunctions };
