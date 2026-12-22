import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

const countedTargetTypes = new Set(['creature', 'object', 'creatureObject']);

function isZeroOrBlank(quantity) {
	if (typeof quantity === 'string') return quantity.trim() === '' || quantity.trim() === '0';
	return quantity === 0;
}

export function checkActionTargets(doc) {
	const findings = [];
	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		for (const [actionId, action] of Object.entries(item?.system?.actions ?? {})) {
			const target = action?.target;
			if (!countedTargetTypes.has(target?.type) || !isZeroOrBlank(target.quantity)) continue;
			findings.push({
				severity: 'warn',
				rule: 'action-target-zero',
				path: `${pathPrefix}system.actions.${actionId}.target.quantity`,
				message: `Action "${action.name || actionId}" on "${item.name}" targets zero (${target.type}).`,
			});
		}
	}
	return findings;
}
