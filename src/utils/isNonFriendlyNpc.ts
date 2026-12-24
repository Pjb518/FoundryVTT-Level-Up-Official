/** Judge the speaking token, or the prototype token when there is none */
function isNonFriendlyNpc(actor: any, speaker: { scene?: any; token?: any }): boolean {
	if (actor?.type !== 'npc') return false;

	const token: any = game.scenes?.get(speaker.scene ?? '')?.tokens.get(speaker.token ?? '');
	const disposition = token?.disposition ?? actor.prototypeToken.disposition;

	return disposition !== CONST.TOKEN_DISPOSITIONS.FRIENDLY;
}

// ----------------------------
// Exports
// ----------------------------
export { isNonFriendlyNpc };
