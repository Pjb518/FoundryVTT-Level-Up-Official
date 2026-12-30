import { getDeterministicBonus } from '#dice/getDeterministicBonus.ts';
import { computeSaveDC } from '#utils/computeSaveDC.ts';
import { formatModifier } from '#utils/formatModifier.ts';
import { getDamageText, resolveFormula } from '#utils/sheets/rows/getRollText.ts';

/**
 * Gets the Roll and Formula cells of a favorite: the attack modifier or save DC, and the damage or healing.
 *
 * A row with several Actions leaves them to the Actions' own rows.
 */
function getFavoriteRolls(actor: any, item: any, actionId: string | null): FavoriteRolls {
	const action = actionId
		? item.actions.get(actionId)
		: item.actions?.count === 1
			? item.actions.first
			: null;

	if (!action) return { roll: '', formula: '', damage: '' };

	const rolls = action.getRollsByType();
	const rollData = actor.getRollData(item);
	const formulas = [...(rolls.damage ?? []), ...(rolls.healing ?? [])]
		.map((roll: any) => resolveFormula(roll.getFormula(), rollData))
		.filter(Boolean);

	return {
		roll: getAttack(rolls.attack?.[0], rollData) || getSave(actor, item, action),
		formula: formulas.join(', '),
		damage: getDamageText(action, rollData),
	};
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getAttack(attack: any, rollData: Record<string, unknown>): string {
	const formula = attack?.getFormula();
	if (!formula) return '';

	const modifier = getDeterministicBonus(formula, rollData);
	if (modifier === null) return '';

	return formatModifier(modifier);
}

function getSave(actor: any, item: any, action: any): string {
	const prompt: any = action.getPromptsByType().savingThrow?.[0];
	if (!prompt) return '';

	const abbreviations: Record<string, string> = CONFIG.A5E.abilityAbbreviations;
	const dc = computeSaveDC(actor, item, prompt.saveDC);

	return [abbreviations[prompt.ability], dc].filter(Boolean).join(' ');
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface FavoriteRolls {
	roll: string;
	formula: string;
	/** Holds the damage with its types, for the tooltip. */
	damage: string;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getAttack, getFavoriteRolls };
