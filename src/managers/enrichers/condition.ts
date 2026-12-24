import type { EnricherDefinition } from '../A5eEnricherManager.ts';
import { parseArguments } from './syntax.ts';
import { createEnricherElement, getRollers } from './utils.ts';

const condition: EnricherDefinition<Record<string, string>> = {
	name: 'condition',

	parse(argString) {
		const args = parseArguments(argString);

		if (!args.id) return { error: 'No id provided.' };
		if (!game.a5e.ConditionManager.conditions.get(args.id))
			return { error: `Invalid condition: ${args.id}.` };

		return { args };
	},

	async render(args) {
		const span = createEnricherElement('effect', args);
		const effect = CONFIG.statusEffects.find((s) => s.id === args.id);
		const label = args.label || game.a5e.ConditionManager.conditions.get(args.id)?.name;

		span.innerHTML = `<img src="${effect?.img}"></i>${label}`;
		// TODO: Make this pretty
		span.dataset.tooltip = effect?.description as unknown as string;

		return span;
	},

	click(link) {
		const { id } = link.dataset;
		if (!id) return;

		for (const actor of getRollers()) actor.toggleStatusEffect(id);
	},
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { condition };
