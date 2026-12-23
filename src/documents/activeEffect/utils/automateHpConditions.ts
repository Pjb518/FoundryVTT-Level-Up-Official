/** Toggles a condition that follows from the actor's hit points */
async function automateHpConditions(
	actor: any,
	changes: any,
	userId: string,
	conditionId: HpConditionId,
): Promise<void> {
	// Guard so only the updating user applies the condition
	if (game.user?.id !== userId) return;

	// Guard for non hp changes
	if (!changes?.system?.attributes?.hp) return;

	const statusId = actor.type === 'npc' && conditionId === 'unconscious' ? 'dead' : conditionId;
	if (!game.a5e.ConditionManager.get(statusId)) return;

	const { value, max } = actor.system.attributes.hp;
	const isApplicable = statusId === 'bloodied' ? value <= max / 2 && value > 0 : value <= 0;
	const overlay = statusId !== 'bloodied';
	const hasCondition = actor.statuses.has(statusId);

	// TODO: Call hook to recharge uses on bloodied

	if (isApplicable && !hasCondition) {
		// Skip follow-ups when immunity blocks the condition
		if (!(await actor.toggleStatusEffect(statusId, { active: true, overlay }))) return;
		Hooks.callAll(`a5e.${statusId}` as any, actor, true);
	} else if (!isApplicable && hasCondition) {
		actor.toggleStatusEffect(statusId, { active: false, overlay });
		Hooks.callAll(`a5e.${statusId}` as any, actor, false);
	}
}

// ----------------------------------------------
// Types
// ----------------------------------------------

type HpConditionId = 'bloodied' | 'unconscious';

// ----------------------------------------------
// Exports
// ----------------------------------------------

export { automateHpConditions };
