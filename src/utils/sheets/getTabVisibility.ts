import { getStatBlockGroups } from '#utils/sheets/lists/getStatBlockGroups.ts';

/** Decides which optional tabs show, from what the actor has and the "always show" settings. */
function getTabVisibility(actor: any) {
	const flags = actor.flags?.a5e ?? {};
	const items = [...actor.items];
	const { attributes, bonuses, spellResources } = actor.system;

	const editing = actor.isEditable && !(flags.sheetIsLocked ?? true);
	const hasBonus =
		Boolean(bonuses?.maneuverDC || bonuses?.spellDC) ||
		Object.keys(CONFIG.A5E.bonusTypes).some(
			(type) => Object.keys(bonuses?.[type] ?? {}).length > 0,
		);

	const hasSpellResource =
		Object.values<any>(spellResources?.slots ?? {}).some((slot) => slot.max > 0) ||
		[spellResources?.points, spellResources?.inventions, spellResources?.artifactCharges].some(
			(resource) => resource?.max > 0,
		);

	return {
		bonuses: editing || hasBonus,
		hacking: Boolean(flags.showHackingTab) || items.some((item) => item.type === 'hacking'),
		maneuvers:
			Boolean(flags.showManeuverTab) ||
			attributes.exertion?.max > 0 ||
			items.some((item) => item.type === 'maneuver' && item.system.degree > 0),
		spells:
			Boolean(flags.showSpellTab) ||
			hasSpellResource ||
			items.some((item) => item.type === 'spell') ||
			(actor.type === 'npc' && getStatBlockGroups(actor).spellcasting.length > 0),
		interactions:
			actor.type !== 'npc' ||
			Boolean(flags.showInteractionsTab) ||
			items.some((item) => item.type === 'interaction'),
	};
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getTabVisibility };
