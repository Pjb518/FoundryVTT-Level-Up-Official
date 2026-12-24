export default function preCreateChatMessage(message, _user, _options, userId) {
	if (game.user.id !== userId) return;

	message.updateSource({
		'flags.core.canPopout': true,
	});
}
