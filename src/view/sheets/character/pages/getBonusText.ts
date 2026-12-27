/** Puts a Bonus into words: what its formula gives, what it applies to and when. */

/**
 * Adds up a formula as far as it can, leaving dice as they are.
 *
 * Expects actor references to be filled in already. A formula that can't be worked out comes back as it is.
 */
function getFormulaResult(formula: string, evaluate: (part: string) => number | null): string {
	const terms = splitTerms(formula);
	const dice = terms.filter((term) => DICE.test(term.text));
	const rest = terms.filter((term) => !DICE.test(term.text));

	const sum = rest.length ? evaluate(rest.map((t) => `${t.sign} ${t.text}`).join(' ')) : 0;
	if (sum === null) return formula;

	const rolls = dice.map((term) => `${term.sign === '-' ? MINUS : '+'}${term.text}`).join('');
	if (rolls && !sum) return rolls;

	return `${rolls}${sum < 0 ? MINUS : '+'}${Math.abs(sum)}`;
}

/** Says what a Bonus applies to, shortened for the row and in full for its tooltip. */
function getReach(type: string, data: any): { short: string; full: string } {
	const context = data.context ?? {};
	const same = (text: string) => ({ short: text, full: text });
	const say = (key: string) => same(_loc(`A5E.bonusesPage.reach.${key}`));

	switch (type) {
		case 'exertion':
			return say('exertion');
		case 'hitPoint':
			return say('hitPoint');
		case 'attacks':
		case 'damage': {
			const chosen: string[] = context.attackTypes ?? [];
			const pair = ATTACK_PAIRS.find(([, keys]) => hasExactly(chosen, keys));
			if (pair) return say(pair[0]);

			// Reads an empty choice as every attack on damage only, as the system does.
			const none = type === 'damage' ? 'allAttacks' : 'noAttacks';
			return list(chosen, CONFIG.A5E.attackTypes, 'allAttacks', none);
		}
		case 'initiative': {
			const chosen = [...(context.abilities ?? []), ...(context.skills ?? [])];
			const options = { ...CONFIG.A5E.abilities, ...CONFIG.A5E.skills };
			return list(chosen, options, 'allInitiative', 'allInitiative');
		}
		case 'healing':
			return list(context.healingTypes, CONFIG.A5E.healingTypes, 'allHealing', 'allHealing');
		case 'hitDice':
			return list(
				context.hitDiceTypes,
				CONFIG.A5E.hitDiceBonusContexts,
				'allHitDice',
				'allHitDice',
			);
		case 'abilities':
			return list(context.abilities, CONFIG.A5E.abilities, 'allAbilities', 'noAbilities');
		case 'movement':
			return list(context.movementTypes, CONFIG.A5E.movement, 'allSpeeds', 'noSpeeds');
		case 'senses':
			return list(context.senses, CONFIG.A5E.senses, 'allSenses', 'noSenses');
		case 'skills':
			return list(context.skills, CONFIG.A5E.skills, 'allSkills', 'noSkills');
		default:
			return same('');
	}
}

/** Lists the conditions of a Bonus in words. */
function getConditions(type: string, data: any): string[] {
	const context = data.context ?? {};
	const say = (key: string, values?: Record<string, string>) =>
		_loc(`A5E.bonusesPage.conditions.${key}`, values);
	const conditions: string[] = [];

	if (type === 'abilities') {
		const rolls = ['base', 'check', 'save'].filter((key) => context.types?.includes(key));
		const words = rolls.map((key) => say(key));
		const last = words.pop();

		if (!last) conditions.push(say('noRolls'));
		else {
			conditions.push(words.length ? say('and', { first: words.join(', '), last }) : last);
		}
	}

	if (context.spellLevels?.length) {
		const levels = context.spellLevels.map((key: string) =>
			_loc(CONFIG.A5E.spellLevels[key] ?? key),
		);
		conditions.push(say('spellLevels', { levels: levels.join(', ') }));
	}

	if (context.damageTypes?.length) {
		const types = context.damageTypes.map((key: string) =>
			_loc(CONFIG.A5E.damageTypes[key] ?? key),
		);
		conditions.push(say('damageRolls', { types: types.join(', ') }));
	}

	if (context.isCritBonus) conditions.push(say('crit'));
	if (context.perLevel) conditions.push(say('perLevel'));

	if (type === 'hitDice') {
		if (data.bonusType === 'override') conditions.push(say('override'));
		else if (data.bonusType === 'modifier') conditions.push(say('modifier'));
		else if (context.perDie) conditions.push(say('perDie'));
	}

	if (context.requiresProficiency) conditions.push(say('proficient'));
	if (context.passiveOnly) conditions.push(say('passive'));
	if (context.isHover) conditions.push(say('hover'));
	if (context.otherwiseBlind) conditions.push(say('blind'));

	return conditions;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const MINUS = '−';

/** Matches a die, such as "d6", "2d6" or "(2)d6", but not the "d(" of "round(". */
const DICE = /(^|[^a-z])\d*d(\d|\(|f|%)|\)d\d/i;

const ATTACK_PAIRS: [string, string[]][] = [
	['weaponAttacks', ['meleeWeaponAttack', 'rangedWeaponAttack']],
	['spellAttacks', ['meleeSpellAttack', 'rangedSpellAttack']],
];

/** Splits a formula at the plus and minus signs that are outside brackets. */
function splitTerms(formula: string): { sign: '+' | '-'; text: string }[] {
	const terms: { sign: '+' | '-'; text: string }[] = [];
	let sign: '+' | '-' = '+';
	let text = '';
	let depth = 0;

	for (const char of formula) {
		if (char === '(') depth += 1;
		if (char === ')') depth -= 1;

		const signs = !depth && (char === '+' || char === '-');
		// Keeps a sign after another operator with the number that follows.
		if (!signs || /[*/%]\s*$/.test(text)) {
			text += char;
			continue;
		}

		if (text.trim()) {
			terms.push({ sign, text: text.trim() });
			sign = '+';
			text = '';
		}

		if (char === '-') sign = sign === '-' ? '+' : '-';
	}

	if (text.trim()) terms.push({ sign, text: text.trim() });
	return terms;
}

function hasExactly(chosen: string[], keys: string[]): boolean {
	return chosen.length === keys.length && keys.every((key) => chosen.includes(key));
}

/** Shortens four or more names to two and a number. */
function list(
	chosen: string[] | undefined,
	options: Record<string, string>,
	all: string,
	none: string,
): { short: string; full: string } {
	const keys = Object.keys(options).filter((key) => chosen?.includes(key));
	const whole = (key: string) => {
		const text = _loc(`A5E.bonusesPage.reach.${key}`);
		return { short: text, full: text };
	};

	if (!keys.length) return whole(none);
	if (keys.length === Object.keys(options).length && keys.length > 1) return whole(all);

	const names = keys.map((key) => _loc(options[key]));
	const full = names.join(', ');
	const short = names.length < 4 ? full : `${names.slice(0, 2).join(', ')} +${names.length - 2}`;

	return { short, full };
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getConditions, getFormulaResult, getReach };
