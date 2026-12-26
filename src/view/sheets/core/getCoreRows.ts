import { RollOverrideManager } from '#managers/RollOverrideManager.ts';
import { getExpertiseDieSize } from '#utils/getExpertiseDieSize.ts';
import { getSkillModifier } from '#utils/getSkillModifier.ts';
import { replaceHyphenWithMinusSign } from '#utils/replaceHyphenWithMinusSign.ts';

/*
 * These return new objects on every call.
 * The actor's data objects keep their identity through updates, so a component holding one
 * of them would not redraw.
 */

function getAbilityRows(actor: any): AbilityRow[] {
	return Object.entries<any>(actor.system.abilities).map(([key, ability]) => ({
		key,
		name: _loc((CONFIG.A5E.abilities as Record<string, string>)[key]),
		value: ability.value,
		// Edit mode shows the score without what Effects add.
		sourceValue: actor._source.system.abilities[key].value,
		check: formatModifier(ability.check.deterministicBonus),
		checkCause: getDisadvantageCause(ability.check),
		save: formatModifier(ability.save.deterministicBonus),
		saveCause: getDisadvantageCause(ability.save),
		saveProficient: Boolean(ability.save.proficient),
	}));
}

function getSkillRows(actor: any): SkillRow[] {
	const flags = actor.flags?.a5e ?? {};
	const showDice = !game.settings.get('a5e', 'hideExpertiseDice');
	const showSpecialties = !game.settings.get('a5e', 'hideSkillSpecialties');

	return Object.entries<any>(actor.system.skills)
		.filter(([key]) => isSkillShown(key))
		.map(([key, skill]) => {
			const ability = actor.system.abilities[skill.ability]?.check;
			const others = ability ? [{ type: 'ability', src: ability }] : [];

			const getDie = (extraDice: number) => {
				if (!showDice) return null;
				const { value } = RollOverrideManager.resolveExpertiseDie(skill, {
					expertiseDice: extraDice,
					others,
				});
				return getExpertiseDieSize(value, false);
			};

			const modifier = getSkillModifier(
				skill,
				actor.system.abilities[skill.ability]?.check.mod ?? 0,
				flags.includeAbilityModifiersForSkills ?? true,
			);

			return {
				key,
				name: _loc((CONFIG.A5E.skills as Record<string, string>)[key]),
				modifier: formatModifier(modifier),
				passive: skill.passive,
				proficiency: getProficiency(skill.proficient, flags.jackOfAllTrades),
				die: getDie(0),
				cause: getDisadvantageCause(skill, others),
				specialties: showSpecialties
					? getSpecialties(key, skill.specialties).map((name) => ({ name, die: getDie(1) }))
					: [],
			};
		});
}

/** Gets the state a click on a skill's proficiency dot moves to. */
function getNextProficiency(current: number): number {
	if (!game.settings.get('a5e', '5eStyleExpertise')) return current ? 0 : 1;

	if (current === 2) return 0;
	return current ? 2 : 1;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function formatModifier(value: number): string {
	return value < 0 ? replaceHyphenWithMinusSign(value) : `+${value}`;
}

/** Names what puts a roll at disadvantage, or returns null when nothing does. */
function getDisadvantageCause(src: any, others: { type: string; src: any }[] = []): string | null {
	const { value } = RollOverrideManager.resolveRollMode(src, 0, { others });
	if (value !== CONFIG.A5E.ROLL_MODE.DISADVANTAGE) return null;

	const sources = [src, ...others.map((other) => other.src)].flatMap((source) => {
		const counts = source.rollModeCounts;
		if (!counts) return [];

		if (counts.override?.value === CONFIG.A5E.ROLL_MODE.DISADVANTAGE) {
			return [counts.override.source];
		}
		return counts.disadvantages?.sources ?? [];
	});

	const names = [...new Set(sources.filter(Boolean))].join(', ');
	if (!names) return _loc('A5E.corePage.disadvantage');

	return _loc('A5E.corePage.disadvantageFrom', { sources: names });
}

function getProficiency(proficient: number, jackOfAllTrades: boolean): Proficiency {
	if (proficient === 2) return 'expertise';
	if (proficient) return 'proficient';
	return jackOfAllTrades ? 'jack' : 'none';
}

function getSpecialties(skillKey: string, specialties: string[] = []): string[] {
	const labels = (CONFIG.A5E.skillSpecialties as Record<string, Record<string, string>>)[skillKey];

	return specialties
		.map((specialty) => _loc(labels?.[specialty] ?? specialty))
		.sort((a, b) => a.localeCompare(b));
}

function isSkillShown(key: string): boolean {
	if (key === 'sci') return Boolean(game.settings.get('a5e', 'showVRCSkills'));
	if (key === 'cul' || key === 'eng') return !game.settings.get('a5e', 'hideA5eSkills');
	return true;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type Proficiency = 'none' | 'jack' | 'proficient' | 'expertise';

type AbilityRow = {
	key: string;
	name: string;
	value: number;
	sourceValue: number;
	check: string;
	checkCause: string | null;
	save: string;
	saveCause: string | null;
	saveProficient: boolean;
};

type SkillRow = {
	key: string;
	name: string;
	modifier: string;
	passive: number | null;
	proficiency: Proficiency;
	die: string | null;
	cause: string | null;
	specialties: { name: string; die: string | null }[];
};

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getAbilityRows, getNextProficiency, getSkillRows };
export type { AbilityRow, SkillRow };
