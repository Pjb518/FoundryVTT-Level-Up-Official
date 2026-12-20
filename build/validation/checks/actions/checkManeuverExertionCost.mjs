import { listExertionConsumers } from '#validation/checks/actions/listExertionConsumers.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

export function checkManeuverExertionCost(doc) {
	const findings = [];
	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		const exertionCost = item?.system?.exertionCost;
		if (item?.type !== 'maneuver' || typeof exertionCost !== 'number') continue;

		for (const { action, actionId, consumer, path } of listExertionConsumers(item, pathPrefix)) {
			if (consumer.quantity === exertionCost) continue;
			const previousQuantity = consumer.quantity;
			consumer.quantity = exertionCost;
			findings.push({
				severity: 'fixed',
				rule: 'maneuver-exertion-mismatch',
				path,
				message: `Maneuver "${item.name}" costs ${exertionCost} exertion, but action "${action.name || actionId}" consumed ${JSON.stringify(previousQuantity)}; set it to ${exertionCost}.`,
			});
		}
	}
	return findings;
}
