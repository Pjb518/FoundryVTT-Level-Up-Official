import type { GenericPromptData } from '../../../dataModels/item/actions/ActionPromptsDataModel.ts';

export default function prepareGenericRollPrompts(
	prompts: [string, GenericPromptData][],
): [string, GenericPromptData][] {
	let count = 0;

	if (!prompts.length) return [];

	return prompts.map(([key, prompt]) => {
		if (!prompt.label) {
			const label = game.i18n.localize('A5E.actions.labels.other');
			count += 1;

			prompt.defaultLabel = `${label} #${count}`;
		}

		return [key, prompt];
	});
}
