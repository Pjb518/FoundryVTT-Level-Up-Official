import type {
	EnricherDefinition,
	EnricherText,
	KnownValues,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';
import type { Condition } from '#managers/ConditionManager.ts';

import { readParameters, resolveName } from './syntax.ts';
import { createEnricherElement, getRollers } from './utils.ts';

const condition: EnricherDefinition<Record<string, string>> = {
	name: 'condition',

	parse: parseCondition,

	getText: getLabel,

	async render(args) {
		const span = createEnricherElement('effect', args);
		const condition = game.a5e.ConditionManager.conditions.get(args.id)!;
		const label = getLabel(args);

		span.innerHTML = `<img src="${condition.img}">${foundry.utils.escapeHTML(label)}`;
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

/** Names the link as written, or after its Condition. */
function getLabel(args: Record<string, string>): string {
	return args.label || game.a5e.ConditionManager.conditions.get(args.id)!.name;
}

function parseCondition(
	{ parts, label }: EnricherText,
	known: KnownValues,
): ParseResult<Record<string, string>> {
	const parameters = readParameters(parts, [], []);
	if ('error' in parameters) return parameters;

	const { first } = parameters.args;
	if (!first) return { error: 'No id provided.' };

	const id = resolveName(first, known.conditions);
	if (!id) return { error: `Invalid condition: ${first}.` };

	const args: Record<string, string> = { id };
	if (label) args.label = label;

	return { args };
}

function getTooltip({ name, description }: Condition) {
	const heading = `<h3 class="a5e-tooltip__heading">${foundry.utils.escapeHTML(name)}</h3>`;

	return description ? `${heading}${_loc(description as string)}` : heading;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { condition };
