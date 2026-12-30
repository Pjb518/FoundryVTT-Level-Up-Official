/** Says what stands on the right of a Bonus or save DC, filling in the actor's numbers. */
import { getFormulaResult } from './getBonusText.ts';

function getBonusValue(actor: any, type: string, data: any): BonusValue {
	const unit: string = data.unit ?? '';
	const formula = String(data.formula ?? '').trim();

	if (type === 'senses' && unit === 'unlimited') {
		return { text: _loc(CONFIG.A5E.visionUnits.unlimited), hint: '', missing: false };
	}

	if (!formula) return { text: _loc('A5E.bonusesPage.noFormula'), hint: '', missing: true };

	// Skips replaced or changed dice, which are not numbers to add.
	const literal = type === 'hitDice' && data.bonusType && data.bonusType !== 'add';
	const text = literal ? formula : getResult(actor, formula);
	const suffix = unit ? ` ${_loc(CONFIG.A5E.distanceAbbreviations[unit] ?? unit)}` : '';

	return {
		text: `${text}${suffix}`,
		hint: text.replace(/^\+/, '') === formula ? '' : _loc('A5E.bonusesPage.formula', { formula }),
		missing: false,
	};
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getResult(actor: any, formula: string): string {
	// Gets the original value only where the Bonus applies.
	if (formula.includes('@original')) return formula;

	try {
		const filled = Roll.replaceFormulaData(formula, actor.getRollData(), { missing: '0' });
		return getFormulaResult(filled, evaluate);
	} catch {
		return formula;
	}
}

function evaluate(expression: string): number | null {
	try {
		return new Roll(expression).evaluateSync().total ?? null;
	} catch {
		return null;
	}
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface BonusValue {
	text: string;
	/** Holds the formula, where the text differs from it. */
	hint: string;
	missing: boolean;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { type BonusValue, getBonusValue };
