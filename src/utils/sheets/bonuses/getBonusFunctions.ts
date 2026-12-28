/** Lists what a user may do with a Bonus, as the groups of its menu. */
import { deleteWithConfirmation } from '#utils/deleteWithConfirmation.ts';
import type { RowCommand, RowGroup } from '#utils/sheets/rows/getRowFunctions.ts';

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
	const add = (command: string, icon: string, label: string, run: () => unknown) =>
		commands.push({ id: command, icon: `fa-solid ${icon}`, label, run });

	if (change && !fromEffect) {
		add('configure', 'fa-gear', _loc('A5E.buttons.tooltips.configure'), () =>
			actor.configureBonus(id, type),
		);
	}

	const source = effect ?? item;
	if (source) {
		const label = _loc('A5E.bonusesPage.goTo', { name: source.name });
		add('goTo', 'fa-arrow-right', label, () => goTo(source));
	}

	if (change) {
		add('duplicate', 'fa-clone', _loc('A5E.buttons.tooltips.duplicate'), () =>
			actor.duplicateBonus(id, type),
		);
	}

	// Leaves out deleting, as an item or Effect decides whether its Bonus exists.
	if (change && !fromEffect && !item) {
		add('delete', 'fa-trash', _loc('A5E.buttons.tooltips.delete'), () =>
			deleteWithConfirmation({ name, type: 'Bonus', delete: () => actor.deleteBonus(id, type) }),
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
