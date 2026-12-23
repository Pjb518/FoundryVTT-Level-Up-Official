import { isFeat } from '#validation/checks/features/isFeat.mjs';
import { listGrantedAbilities } from '#validation/checks/features/listGrantedAbilities.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

const mentalAbilities = ['int', 'wis', 'cha'];

function checkFeatItem(item, pathPrefix) {
	const abilityGrants = Object.values(item.system.grants ?? {}).filter(
		(grant) => grant?.grantType === 'ability',
	);
	const hasAbilityScores = Array.isArray(item.system.asi) && item.system.asi.some(Boolean);
	if (!abilityGrants.length || hasAbilityScores) return null;

	const path = `${pathPrefix}system.asi`;
	const grantedAbilities = listGrantedAbilities(abilityGrants);
	const grantsEveryMentalAbility = mentalAbilities.every((ability) =>
		grantedAbilities.includes(ability),
	);

	if (!grantedAbilities.length || grantsEveryMentalAbility) {
		const reason = grantedAbilities.length
			? 'its ability grant offers Intelligence, Wisdom and Charisma, so set it by hand'
			: 'its ability grant has no abilities to copy';
		return {
			severity: 'warn',
			rule: 'feat-asi-missing',
			path,
			message: `Feat "${item.name}" has an ability grant but no asi; ${reason}.`,
		};
	}

	item.system.asi = grantedAbilities;
	return {
		severity: 'fixed',
		rule: 'feat-asi-missing',
		path,
		message: `Feat "${item.name}" had an ability grant but no asi; set it to ${JSON.stringify(grantedAbilities)}.`,
	};
}

export function checkFeatAbilityScores(doc) {
	return listDocumentItems(doc)
		.filter(({ item }) => isFeat(item))
		.map(({ item, pathPrefix }) => checkFeatItem(item, pathPrefix))
		.filter(Boolean);
}
