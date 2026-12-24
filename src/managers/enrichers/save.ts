import type { EnricherDefinition } from '../A5eEnricherManager.ts';
import { parseArguments } from './syntax.ts';
import { createRollEnricher, getRollers, getRollOptions } from './utils.ts';

const save: EnricherDefinition<Record<string, string>> = {
	name: 'save',

	parse(argString) {
		const args = parseArguments(argString);
		const { type, ability } = args;

		if (!type && !ability) return { error: 'No type or ability provided.' };
		if (type && !SAVE_TYPES.includes(type)) return { error: `Invalid save type ${type}.` };
		if (!type && !(ability in CONFIG.A5E.abilities))
			return { error: `Invalid ability: ${ability}.` };

		return { args };
	},

	render(args, options) {
		const { type, ability } = args;
		const name = type
			? type.capitalize()
			: (CONFIG.A5E.abilities as Record<string, string>)[ability];

		return createRollEnricher(args, options, args.label || `${name} Saving Throw`);
	},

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

function canRollSaveType(actor: any, type: string) {
	if (type === 'death') return Boolean(actor.system.attributes?.death);
	return Boolean(actor.system.abilities?.con);
}

const SAVE_TYPES = ['death', 'concentration'];

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { save };
