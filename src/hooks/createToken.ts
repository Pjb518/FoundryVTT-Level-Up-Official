import { rollHitPoints } from '#utils/rollHitPoints.ts';

async function rollTokenHitDie(token, userID) {
	const { actor } = token;
	const userPlacingToken = game.users.get(userID);
	if (!actor) return;

	// Prevent non-GMs from rolling HP for NPCs
	if (!game.user.isGM) return;
	if (game.user !== userPlacingToken) return;

	// Don't roll HP for PCs
	if (actor.type !== 'npc') return;

	// Respect local and global settings for randomizing HP
	if (!game.settings.get('a5e', 'randomizeNPCHitPoints')) return;
	if (actor.flags?.a5e?.disableRandomizedHP) return;

	await rollHitPoints(actor, {
		flavor: game.i18n.format('A5E.sidebar.hpRollFlavor', { name: token.name }),
		post: !game.settings.get('a5e', 'hideRandomizedHPRolls'),
	});
}

export default async function createToken(token, _options, userId) {
	rollTokenHitDie(token, userId);
}
