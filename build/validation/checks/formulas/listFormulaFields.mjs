import { listActionFormulaFields } from '#validation/checks/formulas/listActionFormulaFields.mjs';

const grantTypesAllowingOriginal = new Set(['ability', 'movement', 'senses', 'skill']);

export function* listFormulaFields(system, systemPath) {
	if (!system || typeof system !== 'object') return;

	yield { path: `${systemPath}.uses.max`, value: system.uses?.max };
	yield { path: `${systemPath}.uses.recharge.formula`, value: system.uses?.recharge?.formula };

	for (const [actionId, action] of Object.entries(system.actions ?? {})) {
		yield* listActionFormulaFields(action, `${systemPath}.actions.${actionId}`);
	}

	for (const [grantId, grant] of Object.entries(system.grants ?? {})) {
		const configPath = `${systemPath}.grants.${grantId}.config`;
		const options = { allowsOriginal: grantTypesAllowingOriginal.has(grant?.grantType) };
		yield { path: `${configPath}.bonus`, value: grant?.config?.bonus, options };
		if (grant?.grantType === 'resource' && Array.isArray(grant?.config?.reference)) {
			for (const [index, reference] of grant.config.reference.entries()) {
				yield { path: `${configPath}.reference[${index}].max`, value: reference?.max };
			}
		}
	}
}
