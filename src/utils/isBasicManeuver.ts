/** Says whether a Maneuver is one of the six every Character can do. */
function isBasicManeuver(item: any): boolean {
	const source: string = item._stats?.compendiumSource ?? item.flags?.core?.sourceId ?? '';
	if (BASIC_IDS.includes(source.split('.').at(-1) ?? '')) return true;

	// Falls back to the name, as older imports kept no source.
	return item.system.degree === 0 && BASIC_NAMES.includes(item.name);
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const BASIC_IDS = [
	'jewmp4pzrg9cdui9',
	'210ihnnejao46r20',
	'c0bv7fsy2akld5lp',
	'9umrahwm68f81d7l',
	'zzg7j7cb0vkgctwi',
	'md35qozzy2fxy2o6',
];
const BASIC_NAMES = ['Grab On', 'Overrun', 'Disarm', 'Grapple', 'Knockdown', 'Shove'];

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isBasicManeuver };
