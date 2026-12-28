/** Lists an actor's Bonuses by type, each with what gives it, and works out their order. */

/**
 * Groups the Bonuses by type, leaving out empty types.
 *
 * Sorted ones come first and new ones follow in the order they were added.
 * Those from an Effect can't be sorted, so they stay last.
 */
function getBonusGroups(actor: any): BonusGroup[] {
	const grants = actor.BonusesManager?.grantBonuses ?? {};

	return Object.keys(CONFIG.A5E.bonusTypes).flatMap((type) => {
		const stored = actor._source.system.bonuses[type] ?? {};

		const bonuses = Object.entries<any>(actor.system.bonuses[type] ?? {}).map(([id, data]) => {
			const fromEffect = !(id in stored);
			const effect =
				fromEffect && data.sourceEffect ? fromUuidSync(data.sourceEffect, { strict: false }) : null;

			return {
				type,
				id,
				data,
				name: (data.label || _loc(CONFIG.A5E.bonusLabels[type].defaultName)) as string,
				img: (data.img || 'icons/svg/upgrade.svg') as string,
				item: (grants[type]?.find((grant: any) => grant.id === id)?.item ?? null) as any,
				effect: effect as any,
				fromEffect,
				sort: 0,
			};
		});

		if (!bonuses.length) return [];

		bonuses.sort((a, b) => getPlace(a) - getPlace(b) || 0);
		bonuses.forEach((bonus, index) => {
			bonus.sort = index;
		});

		return [{ type, bonuses }];
	});
}

/** Puts one Bonus before or after another of its type. */
function moveBonus(bonuses: Bonus[], id: string, targetId: string, after: boolean): Bonus[] {
	const moved = bonuses.find((bonus) => bonus.id === id);
	if (!moved || id === targetId) return bonuses;

	const rest = bonuses.filter((bonus) => bonus !== moved);
	const at = rest.findIndex((bonus) => bonus.id === targetId);
	if (at < 0) return bonuses;

	rest.splice(after ? at + 1 : at, 0, moved);
	return rest;
}

/** Gets the update that saves one type's Bonuses in the given order. */
function getSortUpdates(type: string, bonuses: Bonus[]): Record<string, number> {
	return Object.fromEntries(
		bonuses
			.filter((bonus) => !bonus.fromEffect)
			.map((bonus, index) => [
				`system.bonuses.${type}.${bonus.id}.sort`,
				(index + 1) * CONST.SORT_INTEGER_DENSITY,
			]),
	);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getPlace(bonus: { data: any; fromEffect: boolean }): number {
	if (bonus.fromEffect) return Number.MAX_VALUE;

	return bonus.data.sort || Number.MAX_SAFE_INTEGER;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Bonus {
	type: string;
	id: string;
	data: any;
	name: string;
	img: string;
	/** Holds the item whose Grant gave it. */
	item: any;
	/** Holds the Active Effect it comes from. */
	effect: any;
	fromEffect: boolean;
	/** Holds its place in "my order". */
	sort: number;
}

interface BonusGroup {
	type: string;
	bonuses: Bonus[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { type Bonus, type BonusGroup, getBonusGroups, getSortUpdates, moveBonus };
