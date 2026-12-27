import InitiativeRollDialog from '#view/dialogs/actor/InitiativeRollDialog.svelte';
import GenericRollDialog from '#view/dialogs/initializers/GenericRollDialog.svelte.ts';

import getDefaultInitiativeFormula from './getDefaultInitiativeFormula.ts';

/**
 * Override the default Initiative formula to customize special behaviors of the system.
 * See Combat._getInitiativeFormula for more detail.
 * @returns {string|null}  Final initiative formula for the actor, null when the dialog is closed.
 */
export default async function getInitiativeFormula(options) {
	if (options?.skipRollDialog) {
		return getDefaultInitiativeFormula(this.actor, options);
	}

	const title = game.i18n.format('A5E.initiative.promptTitle', {
		name: this.name,
	});

	const isSimple = !!game.settings.get('a5e', 'simpleInitiative');

	const dialog = new GenericRollDialog(
		this.actor,
		title,
		InitiativeRollDialog,
		{ isSimple },
		options,
		{
			width: 530,
		},
	);

	await dialog.render(true);

	const result = await dialog.promise;

	return result?.rollFormula ?? null;
}
