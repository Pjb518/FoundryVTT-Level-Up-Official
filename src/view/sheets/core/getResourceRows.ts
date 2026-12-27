import { getDeterministicBonus } from '../../../dice/getDeterministicBonus.ts';

/** Lists what Core's resources show: Exertion, favor points, then the actor's own. */
function getResourceRows(actor: any): ResourceRow[] {
	const rows = getRulesRows(actor);
	// Leaves the two that belong to the rules when hiding.
	if (actor.flags?.a5e?.hideGenericResources ?? actor.type === 'npc') return rows;

	for (const [key, resource] of Object.entries<any>(actor.system.resources ?? {})) {
		rows.push(getGenericRow(actor, key, resource));
	}

	return rows;
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getRulesRows(actor: any): ResourceRow[] {
	const { exertion, favorPoints } = actor.system.attributes;
	const rows: ResourceRow[] = [];
	const toRow = (key: string, name: string, pool: any): ResourceRow => ({
		key,
		name: _loc(name),
		path: `system.attributes.${key}.current`,
		value: pool.current,
		max: pool.max,
	});

	if (exertion && (exertion.max || exertion.current)) {
		rows.push(toRow('exertion', 'A5E.exertion.title', exertion));
	}

	if (favorPoints && game.settings.get('a5e', 'showFavorPoints')) {
		rows.push(toRow('favorPoints', 'A5E.consumers.favorPoints', favorPoints));
	}

	return rows;
}

function getGenericRow(actor: any, key: string, resource: any): ResourceRow {
	const row: ResourceRow = {
		key: `resource.${key}`,
		name: resource.name || _loc('A5E.corePage.unnamedResource'),
		path: null,
		value: null,
		max: null,
		resourceKey: key,
		grantedBy: resource.grantedBy ? getGrantedByName(actor, resource.grantedBy) : undefined,
	};

	if (resource.type === 'item') {
		const uses = actor.items.get(resource.itemId)?.system.uses;
		if (!uses) return { ...row, fromItem: true };

		return {
			...row,
			fromItem: true,
			usable: true,
			value: uses.value ?? 0,
			max: getMax(actor, uses.max),
		};
	}

	const path = `system.resources.${key}.value`;

	if (resource.type === 'dice') {
		const keepsCount = resource.consumeType === 'none';

		return {
			...row,
			usable: true,
			dice: `${resource.size}d${resource.denom || 0}`,
			path: keepsCount ? path : null,
			value: keepsCount ? resource.value : null,
		};
	}

	const max = resource.type === 'uses' ? getMax(actor, resource.max) : null;

	return { ...row, path, value: resource.value ?? 0, max };
}

/** Reads the actor's own items, as a compendium actor's can't be looked up by uuid. */
function getGrantedByName(actor: any, uuid: string): string {
	return actor.items.get(uuid.split('.').at(-1))?.name ?? uuid;
}

function getMax(actor: any, formula: string | number | undefined): number | null {
	if (!formula) return null;

	return getDeterministicBonus(formula, actor.getRollData()) ?? null;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface ResourceRow {
	key: string;
	name: string;
	/** Holds where the number is written, or null when the row can't change it. */
	path: string | null;
	value: number | null;
	max: number | null;
	/** Marks the actor's own resources, which can be configured. */
	resourceKey?: string;
	/** Names what gave the resource. */
	grantedBy?: string;
	dice?: string;
	fromItem?: boolean;
	/** Has a use button, for dice and linked items. */
	usable?: boolean;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getResourceRows, type ResourceRow };
