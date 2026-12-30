import getActivationCostLabel from '#utils/summaries/getActivationCostLabel.ts';

import { getActions } from './getActions.ts';

/** Lists the action costs of an item, or of one of its Actions, short and in full. */
function getActionCosts(item: any, actionId: string | null): { short: string; long: string }[] {
	const actions = getActions(item, actionId);
	const costs = actions.flatMap((action: any) => {
		const type = action?.activation?.type;
		if (!type || type === 'none') return [];

		return [
			{
				short: _loc(CONFIG.A5E.abilityActivationTypes[type]),
				long: getActivationCostLabel(item, action) ?? '',
			},
		];
	});

	return [...new Map(costs.map((cost) => [cost.short, cost])).values()];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getActionCosts };
