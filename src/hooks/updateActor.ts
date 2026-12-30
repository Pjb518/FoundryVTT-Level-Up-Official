// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function updateActor(actor, changes, _options, _userId) {
	const keys = Object.keys(changes).filter((k) => k !== '_id');
	const changed = new Set(keys);

	if (changed.has('ownership')) {
		resetSheet(actor);

		// Change token sheets as well.
		const tokens = actor.getActiveTokens();
		tokens.forEach((token) => {
			resetSheet(token.actor);
		});
	}
}

/** Drops the cached sheet, and reopens an NPC's or Follower's open new sheet if this user's access changed. */
function resetSheet(actor) {
	const sheet = actor._sheet;
	actor._sheet = undefined;

	if (!['npc', 'follower'].includes(actor.type) || !sheet?.rendered) return;
	if (sheet.shownPermission === undefined || sheet.shownPermission === actor.permission) return;

	sheet.close().then(() => {
		if (actor.permission >= CONST.DOCUMENT_OWNERSHIP_LEVELS.LIMITED) actor.sheet.render(true);
	});
}
