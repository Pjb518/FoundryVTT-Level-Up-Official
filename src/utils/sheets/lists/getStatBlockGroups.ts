/** Places an NPC's items in the groups of a printed stat block. */

/** Lists the groups in the order a stat block prints them. */
const STAT_BLOCK_SECTIONS = [
	'traits',
	'actions',
	'bonusActions',
	'reactions',
	'legendaryActions',
	'lairActions',
] as const;

/** Sorts the actor's items into the groups, with the pool of legendary actions and the rest. */
function getStatBlockGroups(actor: any): StatBlockGroups {
	const pool = getLegendaryPool(actor);
	const groups = Object.fromEntries(
		STAT_BLOCK_SECTIONS.map((id) => [id, [] as any[]]),
	) as StatBlockGroups['groups'];
	const spellcasting: any[] = [];
	const basicManeuvers: any[] = [];

	for (const item of getSortedItems(actor)) {
		const section = getSection(item, pool);
		if (section === 'spellcasting') spellcasting.push(item);
		else if (section === 'basicManeuvers') basicManeuvers.push(item);
		else if (section) groups[section].push(item);
	}

	for (const id of STAT_BLOCK_SECTIONS) {
		groups[id].sort((a, b) => getRank(a, id, pool) - getRank(b, id, pool));
	}

	return { groups, pool, spellcasting, basicManeuvers };
}

/** Gets the Feature whose uses are the legendary actions, preferring one chosen by hand. */
function getLegendaryPool(actor: any): any {
	const features = getSortedItems(actor).filter((item) => item.type === 'feature');

	return (
		features.find((item) => getChosenSection(item) === 'pool') ??
		features.find((item) => !getChosenSection(item) && POOL_NAME.test(item.name)) ??
		null
	);
}

/** Lists the pool's Actions that are options of their own, not the pool or a Feature again. */
function getPoolOptions(actor: any, pool: any): string[] {
	const toKey = (name: string) =>
		name
			.toLowerCase()
			.trim()
			.replace(/s?\.?$/, '');
	const taken = new Set(
		[...actor.items].filter((item: any) => item.type === 'feature').map((item) => toKey(item.name)),
	);

	return [...(pool.actions?.entries() ?? [])]
		.filter(([, action]) => !POOL_NAME.test(action.name) && !taken.has(toKey(action.name)))
		.map(([id]) => id);
}

function isWeapon(item: any): boolean {
	return item.type === 'object' && item.system.objectType === 'weapon';
}

function isMultiattack(item: any): boolean {
	return MULTIATTACK_NAME.test(item.name);
}

/** Gets the group the item is listed in, chosen by hand or automatic. */
function getListedSection(item: any): string {
	return getChosenSection(item) || (getAutomaticSection(item) ?? '');
}

/** Gets where the item goes with no group chosen by hand. */
function getAutomaticSection(item: any): AutomaticSection {
	const { type, system } = item;

	if (type === 'maneuver' && system.degree === 0) return 'basicManeuvers';
	const isWeaponItem = isWeapon(item);
	if (!isWeaponItem && !['feature', 'maneuver', 'hacking'].includes(type)) return null;

	if (type === 'feature') {
		if (POOL_NAME.test(item.name)) return 'pool';
		if (SPELLCASTING_NAME.test(item.name)) return 'spellcasting';
	}

	if (isWeaponItem || MULTIATTACK_NAME.test(item.name)) return 'actions';

	return SECTION_OF_COST[item.actions?.first?.activation?.type] ?? 'traits';
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
const POOL_NAME = /^legendary actions?\.?$/i;
const SPELLCASTING_NAME = /spellcasting\.?$/i;
// Allows a note after the name, such as "(3/Day)".
const MULTIATTACK_NAME = /^multiattacks?(\s*\(.*\))?\.?$/i;
const RESISTANCE_NAME = /^legendary resistances?(\s*\(.*\))?\.?$/i;

const SECTION_OF_COST: Record<string, StatBlockSection> = {
	action: 'actions',
	bonusAction: 'bonusActions',
	reaction: 'reactions',
	legendaryAction: 'legendaryActions',
	lairAction: 'lairActions',
};

function getSortedItems(actor: any): any[] {
	return [...actor.items].sort((a: any, b: any) => a.sort - b.sort);
}

function getChosenSection(item: any): string {
	return item.flags?.a5e?.section ?? '';
}

function getSection(item: any, pool: any) {
	if (item.id === pool?.id) return 'legendaryActions';

	const chosen = getChosenSection(item) as StatBlockSection;
	if (STAT_BLOCK_SECTIONS.includes(chosen)) return chosen;

	const automatic = getAutomaticSection(item);
	// Lists a second Feature named like the pool among its options.
	return automatic === 'pool' ? 'legendaryActions' : automatic;
}

/** Puts the pool, Multiattack and Legendary Resistance first, then favorites. */
function getRank(item: any, section: StatBlockSection, pool: any): number {
	if (item.id === pool?.id) return 0;
	if (section === 'actions' && MULTIATTACK_NAME.test(item.name)) return 0;
	if (section === 'traits' && RESISTANCE_NAME.test(item.name)) return 0;

	return item.system.favorite ? 1 : 2;
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type StatBlockSection = (typeof STAT_BLOCK_SECTIONS)[number];

type AutomaticSection = StatBlockSection | 'pool' | 'spellcasting' | 'basicManeuvers' | null;

interface StatBlockGroups {
	groups: Record<StatBlockSection, any[]>;
	pool: any;
	spellcasting: any[];
	basicManeuvers: any[];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export {
	getAutomaticSection,
	getLegendaryPool,
	getListedSection,
	getPoolOptions,
	getStatBlockGroups,
	isMultiattack,
	isWeapon,
	SECTION_OF_COST,
	STAT_BLOCK_SECTIONS,
	type StatBlockGroups,
	type StatBlockSection,
};
