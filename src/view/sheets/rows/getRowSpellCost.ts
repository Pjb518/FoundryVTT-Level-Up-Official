import { getSpellCost, type SpellCost, type UsualCost } from '#utils/spellCost.ts';

/**
 * Gets what a spell, or one of its Actions, costs an actor to cast.
 *
 * A spell's own row has a cost only when all its Actions cost the same.
 */
function getRowSpellCost(actor: any, item: any, actionId: string | null): SpellCost | null {
	const ids: string[] = actionId ? [actionId] : [...(item.actions?.keys() ?? [])];
	const costs = ids.map((id) => getActionCost(actor, item, item.actions.get(id)));
	const [first = null] = costs;

	return costs.every((cost) => JSON.stringify(cost) === JSON.stringify(first)) ? first : null;
}

/** Says a cost in the unit it is paid in. */
function getCostText({ kind, amount }: UsualCost): string {
	if (kind === 'slot') return _loc('A5E.spellsPage.cost.slot');

	const key = amount === 1 ? kind.slice(0, -1) : kind;
	return _loc(`A5E.spellsPage.cost.${key}`, { count: String(amount) });
}

/** Says what a spell's cost leaves to pay it with. */
function getCostLeftText(cost: SpellCost): string {
	if (cost.kind === 'slot') {
		const level = _loc((CONFIG.A5E.spellLevels as Record<number, string>)[cost.level]);
		const { left, max } = cost;

		return _loc('A5E.spellsPage.left.slot', { level, left: String(left), max: String(max) });
	}

	return _loc('A5E.spellsPage.left.pool', { cost: getCostText(cost), left: String(cost.left) });
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getActionCost(actor: any, item: any, action: any): SpellCost | null {
	const consumers = Object.values<any>(action?.consumers ?? {}).filter((c) => c.type === 'spell');
	const book = actor.spellBooks?.get(item.system.spellBook || '');
	const { spellResources, attributes, classes } = actor.system;

	return getSpellCost(
		{
			level: item.system.level,
			// Returns here, as the activation spends nothing without a spell consumer selected.
			consumer: consumers.some((c) => c.default) ? consumers[0] : null,
		},
		{
			charges: spellResources.artifactCharges,
			points: spellResources.points,
			slots: spellResources.slots,
			exertion: classes?.startingClass === 'psyknight' ? attributes.exertion : null,
		},
		// Turns nothing off without a book, like the activation.
		book?.config ?? {
			disableSpellConsumers: false,
			showSpellSlots: true,
			showSpellPoints: false,
			showArtifactCharges: false,
		},
		CONFIG.A5E.spellLevelCost,
	);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getCostLeftText, getCostText, getRowSpellCost };
