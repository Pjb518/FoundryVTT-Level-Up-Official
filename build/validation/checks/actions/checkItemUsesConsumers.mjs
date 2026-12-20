import { hasItemUsesConsumer } from '#validation/checks/actions/hasItemUsesConsumer.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

function hasMaxUses(maxUses) {
	if (typeof maxUses === 'number') return maxUses !== 0;
	return typeof maxUses === 'string' && maxUses.trim() !== '' && maxUses.trim() !== '0';
}

function isSpentWithoutRecovery(uses) {
	const hasNoUsesLeft = uses?.value === 0 || uses?.value === '0';
	const hasRecoveryPeriod = typeof uses?.per === 'string' && uses.per.trim() !== '';
	return hasNoUsesLeft && !hasRecoveryPeriod;
}

function describeMissingConsumer(actions) {
	if (!actions.length) return 'it has no actions to spend them';
	return 'none of its actions has an item uses consumer';
}

export function checkItemUsesConsumers(doc) {
	const findings = [];
	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		const uses = item?.system?.uses;
		if (!hasMaxUses(uses?.max) || isSpentWithoutRecovery(uses)) continue;
		const actions = Object.values(item.system.actions ?? {});
		if (actions.some(hasItemUsesConsumer)) continue;
		findings.push({
			severity: 'warn',
			rule: 'item-uses-unconsumed',
			path: `${pathPrefix}system.uses.max`,
			message: `"${item.name}" has uses (max ${JSON.stringify(uses.max)}), but ${describeMissingConsumer(actions)}.`,
		});
	}
	return findings;
}
