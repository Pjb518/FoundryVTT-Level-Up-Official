/** Ranks a Follower Feature up or down by swapping it for the compendium's. */

const PACK = 'a5e.a5e-follower-features';

/** Lists the ranks a Feature's type has, which is none for a homebrew Feature. */
function getRanks(lead: any): Rank[] {
	const index = [...((game.packs.get(PACK)?.index ?? []) as Iterable<any>)];
	if (!index.some((entry) => entry.uuid === lead?.sourceId)) return [];

	return CONFIG.A5E.FOLLOWER_EXPERIENCE_RANKS.flatMap((rank) => {
		const entry = index.find(
			(e) =>
				e.system?.followerType === lead.system.followerType && e.system.experienceType === rank,
		);

		return entry ? [{ rank, uuid: entry.uuid as string }] : [];
	});
}

async function changeRank(actor: any, lead: any, uuid: string) {
	try {
		const source: any = await fromUuid(uuid as any);
		const data: any = game.items.fromCompendium(source, { clearFolder: true });

		// Creates first, so there is never a moment without a Feature.
		const created = await actor.createEmbeddedDocuments('Item', [data]);
		if (created?.length) await lead.delete();
	} catch (error) {
		console.error(error);
		ui.notifications.warn(game.i18n.localize('A5E.follower.rankFailed'));
	}
}

// ----------------------------------------------
// Types
// ----------------------------------------------
type Rank = { rank: string; uuid: string };

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { changeRank, getRanks, type Rank };
