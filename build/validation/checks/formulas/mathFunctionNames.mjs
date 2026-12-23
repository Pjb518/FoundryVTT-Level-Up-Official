export const mathFunctionNames = new Set([
	...Object.getOwnPropertyNames(Math).filter((name) => typeof Math[name] === 'function'),
	'clamp',
	'clamped',
	'roundDecimals',
	'roundFast',
	'normalizeDegrees',
	'normalizeRadians',
	'toDegrees',
	'toRadians',
]);
