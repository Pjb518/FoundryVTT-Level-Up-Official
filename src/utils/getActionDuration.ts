/** Converts an action duration into active effect duration data, or null when unusable */
export default function getActionDuration(
	action: { duration: { unit: string; value: string } } | undefined,
): { value: number; units: string } | null {
	if (!action) return null;

	const value = Number(action.duration.value);
	const units = `${action.duration.unit}s`;
	// @ts-expect-error
	if (!value || !CONST.ACTIVE_EFFECT_DURATION_UNITS.includes(units)) return null;

	return { value, units };
}
