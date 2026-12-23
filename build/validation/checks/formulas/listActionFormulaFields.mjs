const rollTypesRequiringFormula = new Set(['damage', 'healing', 'generic']);

function* listRollFormulaFields(roll, rollPath) {
	const hasDie = Boolean(roll?.die?.number && roll?.die?.denom);
	const hasCritBonus = typeof roll?.critBonus === 'string' && roll.critBonus.trim() !== '';
	yield {
		path: `${rollPath}.formula`,
		value: roll?.formula,
		isRequired: rollTypesRequiringFormula.has(roll?.type) && !hasDie && !hasCritBonus,
		label: roll?.label || roll?.type,
	};
	yield { path: `${rollPath}.bonus`, value: roll?.bonus };
	yield { path: `${rollPath}.critBonus`, value: roll?.critBonus };
	yield { path: `${rollPath}.scaling.config.value`, value: roll?.scaling?.config?.value };
}

export function* listActionFormulaFields(action, actionPath) {
	yield { path: `${actionPath}.uses.max`, value: action?.uses?.max };
	yield { path: `${actionPath}.uses.recharge.formula`, value: action?.uses?.recharge?.formula };
	yield {
		path: `${actionPath}.target.scaling.config.value`,
		value: action?.target?.scaling?.config?.value,
	};
	for (const areaKey of ['height', 'width', 'length', 'quantity']) {
		yield {
			path: `${actionPath}.area.scaling.config.${areaKey}`,
			value: action?.area?.scaling?.config?.[areaKey],
		};
	}

	for (const [rollId, roll] of Object.entries(action?.rolls ?? {})) {
		yield* listRollFormulaFields(roll, `${actionPath}.rolls.${rollId}`);
	}

	for (const [promptId, prompt] of Object.entries(action?.prompts ?? {})) {
		const promptPath = `${actionPath}.prompts.${promptId}`;
		yield { path: `${promptPath}.formula`, value: prompt?.formula };
		yield { path: `${promptPath}.saveDC.bonus`, value: prompt?.saveDC?.bonus };
	}
}
