/** Writes an Action's damage and healing with the actor's values filled in, for rows and Core. */

function resolveFormula(formula: string, rollData: Record<string, unknown>): string {
	return Roll.replaceFormulaData(formula, rollData, { missing: '0' })
		.replace(/\s*\+\s*-\s*/g, '-')
		.replace(/\s*([+-])\s*/g, '$1')
		.replace(/\+0(?![\dd])/g, '');
}

/** Names each damage roll's type, where it has one. */
function getDamageText(action: any, rollData: Record<string, unknown>): string {
	const types: Record<string, string> = CONFIG.A5E.damageTypes;
	const rolls: any[] = action.getRollsByType().damage ?? [];

	return rolls
		.map((roll) => {
			const type = types[roll.damageType];
			const formula = resolveFormula(roll.getFormula(), rollData);

			return [formula, type ? _loc(type) : ''].filter(Boolean).join(' ');
		})
		.filter(Boolean)
		.join(', ');
}

function getHealingText(action: any, rollData: Record<string, unknown>): string {
	const rolls: any[] = action.getRollsByType().healing ?? [];

	return rolls
		.map((roll) => resolveFormula(roll.getFormula(), rollData))
		.filter(Boolean)
		.map((value) => _loc('A5E.spellsPage.healing', { value }))
		.join(', ');
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getDamageText, getHealingText, resolveFormula };
