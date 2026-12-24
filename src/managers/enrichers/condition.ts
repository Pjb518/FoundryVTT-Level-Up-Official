import type { EnricherDefinition } from '../A5eEnricherManager.ts';
import type { Condition } from '../ConditionManager.ts';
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
		const condition = game.a5e.ConditionManager.conditions.get(args.id)!;
		const label = args.label || condition.name;

		span.innerHTML = `<img src="${condition.img}"></i>${label}`;
		span.dataset.tooltip = getTooltip(condition);
		span.dataset.tooltipClass = 'a5e-tooltip a5e-tooltip--dark a5e-tooltip--effect-summary';

		return span;
	},

	click(link) {
		const { id } = link.dataset;
		if (!id) return;

		for (const actor of getRollers(link)) actor.toggleStatusEffect(id);
	},
};

// ----------------------------------------------
// Helpers
// ----------------------------------------------

function getTooltip({ name, description }: Condition) {
	const heading = `<h3 class="a5e-tooltip__heading">${foundry.utils.escapeHTML(name)}</h3>`;

	return description ? `${heading}${_loc(description as string)}` : heading;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { condition };
