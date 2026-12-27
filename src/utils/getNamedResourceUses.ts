import { getDeterministicBonus } from '../dice/getDeterministicBonus.ts';

/**
 * Finds the uses behind a formula such as `@resource.ki`, and where to write them.
 *
 * Returns null when the resource holds no number of uses.
 */
function getNamedResourceUses(actor: any, formula: string) {
	const slug = /@resource\.([\w-]+)/.exec(formula)?.[1];
	const resource = slug ? actor.system.resources?.[slug] : null;
	if (!resource) return null;

	if (resource.type === 'item') {
		const item = actor.items.get(resource.itemId);
		if (!item) return null;

		return toUses(actor, item, 'system.uses.value', item.system.uses);
	}

	if (resource.type === 'dice' && resource.consumeType !== 'none') return null;

	return toUses(actor, actor, `system.resources.${slug}.value`, resource);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function toUses(actor: any, document: any, path: string, uses: any): ResourceUses {
	const max = uses?.max ? getDeterministicBonus(uses.max, actor.getRollData()) : 0;

	return { document, path, value: uses?.value ?? 0, max: max ?? 0 };
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ResourceUses {
	document: any;
	path: string;
	value: number;
	/** Returns 0 when there is no maximum. */
	max: number;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getNamedResourceUses, type ResourceUses };
