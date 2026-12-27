/**
 * Gets the number a sheet shows for a skill.
 *
 * The skill's deterministic bonus holds everything but the ability modifier,
 * which the "Include ability modifiers" sheet setting can leave out.
 */
function getSkillModifier(
	skill: { deterministicBonus: number },
	abilityModifier: number,
	includeAbilityModifier: boolean,
): number {
	return skill.deterministicBonus + (includeAbilityModifier ? abilityModifier : 0);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getSkillModifier };
