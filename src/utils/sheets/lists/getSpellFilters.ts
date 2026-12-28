import { CASTING_TIMES, type SpellFilterGroup } from './getSpellList.ts';

/** Gets every filter of the spell list, in the order the menu has them. */
function getSpellFilters(): SpellFilterGroup[] {
	const { abilityActivationTypes, spellComponents, spellSchools } = CONFIG.A5E;
	const times: Record<string, string> = abilityActivationTypes;
	const otherTimes = Object.keys(times).filter((time) => !CASTING_TIMES.includes(time));

	const casting = [
		{ key: 'casting:cast', label: 'A5E.spellsPage.filters.canCast' },
		{ key: 'casting:will', label: 'A5E.spellsPage.atWill', needs: 'atWill' },
		{ key: 'casting:concentration', label: 'A5E.SpellConcentration' },
		{ key: 'casting:ritual', label: 'A5E.spellsPage.filters.ritual' },
		{ key: 'casting:rare', label: 'A5E.spellsPage.filters.rare' },
	].map((option) => ({ ...option, label: _loc(option.label) }));

	return [
		{ id: 'casting', label: _loc('A5E.spellsPage.filters.casting'), options: casting },
		{
			id: 'time',
			label: _loc('A5E.spellsPage.filters.time'),
			options: getOptions(
				'time',
				[...CASTING_TIMES, ...otherTimes].map((time) => [time, times[time]]),
			),
		},
		{
			id: 'component',
			label: _loc('A5E.spellsPage.filters.components'),
			options: getOptions('component', Object.entries(spellComponents)),
		},
		{
			id: 'primary',
			label: _loc('A5E.spellsPage.filters.primary'),
			options: getOptions('primary', Object.entries(spellSchools.primary)).sort(byLabel),
		},
		{
			id: 'secondary',
			label: _loc('A5E.spellsPage.filters.secondary'),
			folded: true,
			counted: true,
			options: getOptions('secondary', Object.entries(spellSchools.secondary)).sort(byLabel),
		},
	];
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function getOptions(group: string, entries: [string, string][]) {
	return entries.map(([value, label]) => ({ key: `${group}:${value}`, label: _loc(label) }));
}

function byLabel(a: { label: string }, b: { label: string }): number {
	return a.label.localeCompare(b.label);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getSpellFilters };
