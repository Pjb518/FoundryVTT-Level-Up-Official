/** Opens a row's document on a right click, where the user's setting asks for it. */
function openOnRightClick(event: MouseEvent, open: () => unknown) {
	if (!game.settings.get('a5e', 'itemRightClickConfigure')) return;
	// Leaves fields their own menu, to paste with.
	if ((event.target as HTMLElement).closest('input, select')) return;

	event.preventDefault();
	open();
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { openOnRightClick };
