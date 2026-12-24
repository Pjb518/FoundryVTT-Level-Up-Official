export default function registerConditionsConfig() {
	/** Display names keyed by condition id, filled from ConditionManager during setup. */
	const conditions: Record<string, string> = {};

	/** Condition ids whose level is mirrored in system.attributes. */
	const conditionLevelAttributes = ['corruption', 'fatigue', 'inebriated', 'strife'] as const;

	return { conditions, conditionLevelAttributes };
}
