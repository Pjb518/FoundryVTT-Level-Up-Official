/** Lists what a user may do with an effect. The menu and an opened row's buttons come from it. */
import { endStance } from '#utils/activeStance.ts';
import { endConcentration } from '#utils/concentration.ts';
import { deleteWithConfirmation } from '#utils/deleteWithConfirmation.ts';
import type { RowCommand, RowGroup } from '#utils/sheets/rows/getRowFunctions.ts';

import { canDeleteEffect } from './canDeleteEffect.ts';
import {
	getLockReason,
	getSourceItem,
	isConcentrationEffect,
	isStanceRow,
} from './getEffectList.ts';

function getEffectFunctions(
	actor: any,
	effect: any,
	{ canChange, editing, share, goTo }: Options,
): RowGroup[] {
	if (!actor.isOwner) return [];

	const first: RowCommand[] = [];

	if (canChange) {
		if (isStanceRow(actor, effect)) {
			first.push(
				command('endStance', 'fa-xmark', 'A5E.effectsPage.endStance', () => endStance(actor)),
			);
		} else if (!getLockReason(effect)) {
			const off = effect.disabled;

			first.push(
				command(
					'toggle',
					off ? 'fa-toggle-on' : 'fa-toggle-off',
					off ? 'A5E.effectsPage.turnOn' : 'A5E.effectsPage.turnOff',
					() => effect.toggleActiveState(),
				),
			);
		}

		if (isConcentrationEffect(actor, effect)) {
			first.push(
				command('endConcentration', 'fa-xmark', 'A5E.effectsPage.endConcentration', () =>
					endConcentration(actor),
				),
			);
		}
	}

	first.push(command('share', 'fa-share', 'A5E.rows.share', () => share(effect)));

	const item = getSourceItem(effect);
	if (item?.id && actor.items.get(item.id)?.uuid === item.uuid) {
		first.push({
			id: 'goTo',
			icon: 'fa-solid fa-arrow-right',
			label: _loc('A5E.effectsPage.goTo', { name: item.name }),
			run: () => goTo(item),
		});
	}

	const groups: RowGroup[] = [{ commands: first }];
	if (canChange && editing) groups.push({ commands: getEditCommands(effect) });

	return groups.filter((group) => group.commands.length);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------

function getEditCommands(effect: any): RowCommand[] {
	const passive = effect.type === 'passive';
	const commands = [
		command('configure', 'fa-gear', 'A5E.buttons.tooltips.configure', () =>
			effect.sheet?.render(true),
		),
	];

	if (!passive) {
		commands.push(
			command('duplicate', 'fa-clone', 'A5E.buttons.tooltips.duplicate', () =>
				effect.duplicateEffect(),
			),
		);
	}

	if (canDeleteEffect(effect)) {
		commands.push(
			command('delete', 'fa-trash', 'A5E.buttons.tooltips.delete', () =>
				deleteWithConfirmation({
					name: effect.name,
					type: 'Active Effect',
					delete: () => effect.delete(),
				}),
			),
		);
	}

	return commands;
}

function command(id: string, icon: string, label: string, run: () => unknown): RowCommand {
	return { id, icon: `fa-solid ${icon}`, label: _loc(label), run };
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Options {
	/** Says whether the user owns the actor and the sheet can be edited. */
	canChange: boolean;
	/** Says whether the sheet is unlocked. */
	editing: boolean;
	share: (effect: any) => unknown;
	goTo: (item: any) => unknown;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getEffectFunctions };
