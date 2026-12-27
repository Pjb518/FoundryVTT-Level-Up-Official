/** Works out what a Feature's row and group say about it: where it came from, what it gives and spends. */
import { getEnricherText } from '../../../managers/A5eEnricherManager.ts';

/** Gets the item that granted a Feature, and at which level, where the actor's grants know. */
function getGrantSource(actor: any, item: any): { source: any; level: number } | null {
	const [grantId] = actor.grants?.grantedFeatureDocuments.get(item.id) ?? [];
	const grant = grantId ? actor.grants.get(grantId) : null;

	return grant?.item ? { source: grant.item, level: grant.level } : null;
}

/** Follows the grants back to the closest item of one of the types, such as a feat's Class. */
function findGrantingItem(actor: any, item: any, types: string[]): any {
	const seen = new Set<string>();
	let current = item;

	while (current && !seen.has(current.id)) {
		seen.add(current.id);
		current = getGrantSource(actor, current)?.source;
		if (current && types.includes(current.type)) return current;
	}

	return null;
}

/** Gets the level a Feature came at, leaving out the first level of a Heritage and the like. */
function getFeatureLevel(actor: any, item: any): number | null {
	const granted = getGrantSource(actor, item);
	if (!granted) return null;

	const fromClass = ['class', 'archetype'].includes(granted.source.type);
	return fromClass || granted.level > 1 ? granted.level : null;
}

/** Says where a Feature came from, what it requires and what it gives. */
function getFeatureOrigin(actor: any, item: any): string[] {
	const source = getGrantSource(actor, item)?.source;
	const level = getFeatureLevel(actor, item);
	const lines: string[] = [];

	if (source) {
		const cls = source.type === 'archetype' ? source.class : null;
		const name = cls ? `${source.name} (${cls.name})` : source.name;

		lines.push(
			level
				? _loc('A5E.featuresPage.fromAtLevel', { name, level })
				: _loc('A5E.featuresPage.from', { name }),
		);
	}

	const { prerequisite } = item.system;
	if (prerequisite) lines.push(_loc('A5E.featuresPage.requires', { value: prerequisite }));

	const gives = getGiven(actor, item);
	if (gives.length) lines.push(_loc('A5E.featuresPage.gives', { value: gives.join(', ') }));

	return lines;
}

/** Says whether a Feature has anything to use. */
function isUsableFeature(item: any): boolean {
	return !!(item.actions?.count || item.system.uses?.max);
}

/**
 * Gets the start of a description as plain text.
 *
 * Leaves unrevealed secrets out for everyone, as a row is not the place to read them.
 */
function getExcerpt(html: string, relativeTo?: any): string {
	const spaced = getEnricherText(html ?? '', { relativeTo })
		.replace(/<\/(p|div|li|h\d|tr|td)>|<br\s*\/?>/g, ' $&')
		// Core's links and rolls show their label, or what they would roll.
		.replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, '$1')
		.replace(/@\w+\[[^\]]*\]/g, '')
		.replace(/\[\[[^\]]*\]\]\{([^}]*)\}/g, '$1')
		.replace(/\[\[(?:\/\w+\s*)?([^\]]*)\]\]/g, '$1');

	const { body } = new DOMParser().parseFromString(spaced, 'text/html');
	for (const secret of body.querySelectorAll('section.secret:not(.revealed)')) secret.remove();

	const text = body.textContent ?? '';
	return text.replace(/\s+/g, ' ').trim().slice(0, 200);
}

/** Lists what using an item, or one of its Actions, takes from the actor. */
function getSpends(actor: any, item: any, actionId: string | null): string[] {
	const actions = actionId ? [item.actions.get(actionId)] : [...(item.actions?.values() ?? [])];

	const spends = actions.flatMap((action: any) =>
		Object.values<any>(action?.consumers ?? {}).flatMap((consumer) => {
			const { type, quantity, resource, resourceSlug } = consumer;
			if (!quantity) return [];
			if (type === 'hitDice') return [`${quantity} ${_loc('A5E.hitDice.title')}`];
			if (type !== 'resource' || !resource) return [];

			const config = (CONFIG.A5E.resourceConsumerConfig as Record<string, any>)[resource];
			// Older consumers name one of the four old resources, or inspiration.
			const isNamed = resource === 'namedResource' || resource in OLD_RESOURCE_LABELS;
			const name = isNamed ? actor.system.resources?.[resourceSlug]?.name : null;
			const label =
				config?.label ?? OLD_RESOURCE_LABELS[resource] ?? 'A5E.consumers.resources.title';

			return [`${quantity} ${name || _loc(label)}`];
		}),
	);

	return [...new Set<string>(spends)];
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const OLD_RESOURCE_LABELS: Record<string, string> = {
	inspiration: 'A5E.consumers.inspiration',
	primaryResource: 'A5E.consumers.resources.titlePluralPrimary',
	secondaryResource: 'A5E.consumers.resources.titlePluralSecondary',
	tertiaryResource: 'A5E.consumers.resources.titlePluralTertiary',
	quaternaryResource: 'A5E.consumers.resources.titlePluralQuaternary',
};

/** Names what a Feature's applied grants added, skipping grants nobody named. */
function getGiven(actor: any, item: any): string[] {
	const grants = [...(actor.grants?.values() ?? [])].filter(
		(grant: any) => grant.item?.id === item.id,
	);

	const names = grants.flatMap((grant: any) => {
		const ids = [...(grant.applied?.documentIds ?? [])];
		if (ids.length) return ids.map((id: string) => actor.items.get(id)?.name);

		return /^New .*Grant$/.test(grant.name) ? [] : [grant.name];
	});

	return [...new Set<string>(names.filter(Boolean))];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	findGrantingItem,
	getExcerpt,
	getFeatureLevel,
	getFeatureOrigin,
	getSpends,
	isUsableFeature,
};
