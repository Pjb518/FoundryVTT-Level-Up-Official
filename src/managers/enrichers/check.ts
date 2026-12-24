import type { EnricherDefinition } from '../A5eEnricherManager.ts';
import { parseArguments } from './syntax.ts';
import { createRollEnricher, getRollers, getRollOptions } from './utils.ts';

const check: EnricherDefinition<Record<string, string>> = {
	name: 'check',

	parse(argString) {
		const args = parseArguments(argString);
		const { ability, skill } = args;

		if (!skill && !ability) return { error: 'No ability or skill provided.' };
		if (ability && !(ability in CONFIG.A5E.abilities))
			return { error: `Invalid ability: ${ability}.` };
		if (skill && !(skill in CONFIG.A5E.skills)) return { error: `Invalid skill: ${skill}.` };

		return { args };
	},

	render(args, options) {
		const { ability, skill } = args;
		const name = skill
			? (CONFIG.A5E.skills as Record<string, string>)[skill]
			: (CONFIG.A5E.abilities as Record<string, string>)[ability];

		return createRollEnricher(args, options, args.label || `${name} Check`);
	},

	click(link, event) {
		const { ability, skill } = link.dataset;
		const rollOptions = skill
			? getRollOptions(link, event, {
					ability: { name: 'abilityKey', type: 'string' },
					minroll: { name: 'minRoll', type: 'number' },
				})
			: getRollOptions(link, event);

		const canRoll = (actor: any) =>
			Boolean(skill ? actor.system.skills?.[skill] : actor.system.abilities?.[ability!]);

		for (const actor of getRollers(link, canRoll)) {
			if (skill) actor.rollSkillCheck(skill, rollOptions);
			else if (ability) actor.rollAbilityCheck(ability, rollOptions);
		}
	},
};

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { check };
