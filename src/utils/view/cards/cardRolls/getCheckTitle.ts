
export function getCheckTitle(messageData) {
	const { abilities, skills } = CONFIG.A5E;
	const { abilityKey, saveType, skillKey } = messageData;
	const ability = _loc(abilities[abilityKey]);
	const skill = skills[skillKey];

	switch (messageData.cardType) {
		case 'abilityCheck':
			return _loc('A5E.abilities.headings.checkSpecific', { ability });
		case 'hitDice':
			return messageData.title;
		case 'savingThrow':
			switch (saveType) {
				case 'concentration':
					return _loc('A5E.rollLabels.concentrationCheck');
				case 'death':
					return _loc('A5E.deathSavingThrow.title');
				default:
					return _loc('A5E.rollLabels.prompts.savingThrow', { ability });
			}
		case 'skillCheck':
			return ability
				? _loc('A5E.skillLabels.checks.ability', { skill, ability })
				: _loc('A5E.skillLabels.checks.skillSpecific', { skill });
		default:
			return null;
	}
}
