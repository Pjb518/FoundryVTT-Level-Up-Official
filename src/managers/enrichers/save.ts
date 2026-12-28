import type {
	EnricherDefinition,
	EnricherText,
	KnownValues,
	ParseResult,
} from '#managers/A5eEnricherManager.ts';

import {
	ABILITY_NAMES,
	ROLL_FLAGS,
	ROLL_OPTIONS,
	readParameters,
	readRollArguments,
	resolveName,
} from './syntax.ts';
import { createRollEnricher, getRollers, getRollOptions, showDC } from './utils.ts';

const save: EnricherDefinition<Record<string, string>> = {
	name: 'save',

	parse: parseSave,

	getText: getLabel,

	render(args, options) {
		return createRollEnricher(args, options, getLabel(args));
	},

	onShow: showDC,

	click(link, event) {
		const { type, ability } = link.dataset;
		const rollOptions = getRollOptions(link, event, {
			type: { name: 'saveType', type: 'string' },
		});

		// Leaves other saves to the targets, not to the actor that forces them
		const canRoll = type ? (actor: any) => canRollSaveType(actor, type) : undefined;

		for (const actor of getRollers(link, canRoll)) {
			if (type === 'death') actor.rollDeathSavingThrow(rollOptions);
			else if (type === 'concentration') actor.rollSavingThrow('con', rollOptions);
			else if (ability) actor.rollSavingThrow(ability, rollOptions);
		}
	},
};

// ----------------------------------------------
// Helpers
// ----------------------------------------------

/** Names the link as written, or after its save. */
function getLabel({ label, type, ability }: Record<string, string>): string {
	const name = type ? type.capitalize() : (CONFIG.A5E.abilities as Record<string, string>)[ability];

	return label || `${name} Saving Throw`;
}

function parseSave(
	{ parts, label }: EnricherText,
	known: KnownValues,
): ParseResult<Record<string, string>> {
	const parameters = readParameters(parts, ROLL_FLAGS, ROLL_OPTIONS);
	if ('error' in parameters) return parameters;

	const result = readRollArguments(parameters.args);
	if ('error' in result) return result;

	const { args } = result;
	const { first } = parameters.args;
	if (!first) return { error: 'No type or ability provided.' };

	const type = resolveName(first, SAVE_TYPES);
	const ability = resolveName(first, known.abilities, ABILITY_NAMES);

	if (type) args.type = type;
	else if (ability) args.ability = ability;
	else return { error: `Invalid save: ${first}.` };

	if (label) args.label = label;

	return { args };
}

const SAVE_TYPES = ['death', 'concentration'];

function canRollSaveType(actor: any, type: string) {
	if (type === 'death') return Boolean(actor.system.attributes?.death);
	return Boolean(actor.system.abilities?.con);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { save };
