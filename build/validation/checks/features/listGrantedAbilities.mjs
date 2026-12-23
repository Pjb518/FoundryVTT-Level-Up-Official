export function listGrantedAbilities(abilityGrants) {
	const grantedAbilities = new Set();
	for (const grant of abilityGrants) {
		const abilities = grant.config?.abilities ?? grant.abilities ?? {};
		for (const ability of [...(abilities.base ?? []), ...(abilities.options ?? [])]) {
			if (ability) grantedAbilities.add(ability);
		}
	}
	return [...grantedAbilities];
}
