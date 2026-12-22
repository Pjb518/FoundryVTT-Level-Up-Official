
export function prepareAbilityOptions(
  includeNullValue = false,
  includeNoneValue = false,
) {
  const abilities = Object.entries(CONFIG.A5E.abilityAbbreviations).map(
    ([key, value]) => [key, _loc(value as string)],
  );

  if (includeNullValue) abilities.unshift([null, _loc("A5E.None")]);
  if (includeNoneValue) abilities.unshift(["none", _loc("A5E.None")]);

  return abilities;
}
