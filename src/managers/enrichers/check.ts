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
	SKILL_NAMES,
	unescapeValue,
} from './syntax.ts';
import { createRollEnricher, getRollers, getRollOptions, showDC } from './utils.ts';

const check: EnricherDefinition<Record<string, string>> = {
	name: 'check',

	parse: parseCheck,

	getText: getLabel,

	render(args, options) {
		return createRollEnricher(args, options, getLabel(args));
	},

	onShow: showDC,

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
// Helpers
// ----------------------------------------------

/** Names the link as written, or after its skill or ability. */
function getLabel({ label, ability, skill }: Record<string, string>): string {
	const name = skill
		? (CONFIG.A5E.skills as Record<string, string>)[skill]
		: (CONFIG.A5E.abilities as Record<string, string>)[ability];

	return label || `${name} Check`;
}

function parseCheck(
	{ parts, label }: EnricherText,
	known: KnownValues,
): ParseResult<Record<string, string>> {
	const parameters = readParameters(parts, ROLL_FLAGS, [...ROLL_OPTIONS, 'ability', 'minroll']);
	if ('error' in parameters) return parameters;

	const result = readRollArguments(parameters.args);
	if ('error' in result) return result;

	const { args } = result;
	const { first, options } = parameters.args;
	if (!first) return { error: 'No ability or skill provided.' };

	const skill = resolveName(first, known.skills, SKILL_NAMES);
	const abilityName = skill ? unescapeValue(options.ability ?? '') : first;

	if (skill) {
		args.skill = skill;
		if (options.minroll) args.minroll = unescapeValue(options.minroll);
	} else if (options.ability) return { error: 'Only a skill check can name a second ability.' };
	else if (options.minroll) return { error: 'Unknown key: minroll.' };

	if (abilityName) {
		const ability = resolveName(abilityName, known.abilities, ABILITY_NAMES);
		if (!ability) return { error: `Invalid ability or skill: ${abilityName}.` };
		args.ability = ability;
	}

	if (label) args.label = label;

	return { args };
}

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { check };
