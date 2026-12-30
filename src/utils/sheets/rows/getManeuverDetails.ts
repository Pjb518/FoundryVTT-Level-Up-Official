/** Works out what a Maneuver's row says about it: what it spends, why that was lowered and where it came from. */
import { getActions } from './getActions.ts';

/** Lists the different amounts of Exertion that using a Maneuver, or one of its Actions, takes. */
function getExertionSpends(item: any, actionId: string | null): number[] {
	const actions = getActions(item, actionId);
	const amounts = actions.flatMap((action: any) =>
		Object.values<any>(action?.consumers ?? {})
			.filter((c) => c.type === 'resource' && c.resource === 'exertion')
			.map((c) => (c.quantity ?? 0) as number),
	);

	// Keeps a cost a grant lowered to nothing, which a plain 0 is not.
	const lowered = item.system.originalExertionCost > item.system.exertionCost;

	return [...new Set(amounts)].filter((a) => a > 0 || lowered).sort((a, b) => a - b);
}

/** Says whether the actor can pay for it, where paying for any one of its Actions is enough. */
function canPayExertion(actor: any, item: any, actionId: string | null): boolean {
	const spends = getExertionSpends(item, actionId);
	// Lets actors without a pool, such as NPCs, pay for anything.
	const { exertion } = actor.system.attributes;

	return !exertion || !spends.length || spends[0] <= exertion.current;
}

/** Says what a lowered cost was before and, where the grants know, what lowered it. */
function getLoweredText(actor: any, item: any, actionId: string | null): string {
	const { exertionCost, originalExertionCost } = item.system;
	if (!(originalExertionCost > exertionCost)) return '';
	if (!getExertionSpends(item, actionId).includes(exertionCost)) return '';

	const name = getGrant(actor, item)?.item?.name;
	const values = { value: exertionCost, original: originalExertionCost, name };

	return _loc(
		name ? 'A5E.maneuversPage.lowered' : 'A5E.maneuversPage.loweredUnknown',
		values as Record<string, any>,
	);
}

/** Lists the degree, the prerequisite, the source and the lowered cost for an opened row. */
function getManeuverOrigin(actor: any, item: any, actionId: string | null): string[] {
	const { degree, prerequisite } = item.system;
	const lines = [getDegreeName(degree)];

	if (prerequisite) lines.push(_loc('A5E.featuresPage.requires', { value: prerequisite }));

	const grant = getGrant(actor, item);
	if (grant?.item) {
		const values = { name: grant.item.name, level: grant.level };

		lines.push(
			grant.level > 1
				? _loc('A5E.featuresPage.fromAtLevel', values)
				: _loc('A5E.featuresPage.from', values),
		);
	}

	const lowered = getLoweredText(actor, item, actionId);
	if (lowered) lines.push(_loc('A5E.maneuversPage.exertionLine', { value: lowered }));

	return lines;
}

function getDegreeName(degree: number): string {
	return degree
		? _loc((CONFIG.A5E.maneuverDegrees as Record<number, string>)[degree])
		: _loc('A5E.maneuversPage.basic');
}

function getTraditionName(tradition: string): string {
	if (!tradition) return '';

	return _loc((CONFIG.A5E.maneuverTraditions as Record<string, string>)[tradition] ?? tradition);
}

/** Names the saving throw an Action asks for, such as "Str or Dex save". */
function getSaveFact(action: any): string {
	const abilities = Object.values<any>(action?.prompts ?? {})
		.filter((p) => p.type === 'savingThrow' && p.ability)
		.map((p) =>
			_loc((CONFIG.A5E.abilityAbbreviations as Record<string, string>)[p.ability] ?? p.ability),
		);

	if (!abilities.length) return '';

	const ability = [...new Set(abilities)].join(` ${_loc('A5E.maneuversPage.or')} `);
	return _loc('A5E.maneuversPage.save', { ability });
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getGrant(actor: any, item: any): any {
	return [...(actor.grants?.values() ?? [])].find(
		(grant: any) =>
			grant.applied?.documentType === 'maneuver' &&
			[...(grant.applied.documentIds ?? [])].includes(item.id),
	);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	canPayExertion,
	getDegreeName,
	getExertionSpends,
	getLoweredText,
	getManeuverOrigin,
	getSaveFact,
	getTraditionName,
};
