/** Checks direct immunity, then one step of implied immunity */
function isConditionImmune(
	conditionId: string,
	{ conditionImmunities = [], damageImmunities = [] }: ImmunityTraits,
	{ conditions = [], damageTypes = [] }: CoveredBy = {},
): boolean {
	if (conditionImmunities.includes(conditionId)) return true;

	return (
		[...conditions].some((id) => conditionImmunities.includes(id)) ||
		[...damageTypes].some((type) => damageImmunities.includes(type))
	);
}

// Types

type ImmunityTraits = { conditionImmunities?: string[]; damageImmunities?: string[] };

type CoveredBy = { conditions?: Iterable<string>; damageTypes?: Iterable<string> };

// Exports

export default isConditionImmune;
