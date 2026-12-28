/** Places and dismisses the menus and panels that open over a sheet. */

/** Gets where to open the menu of a menu button. */
function getButtonAnchor(event: MouseEvent): Anchor {
	const opener = event.currentTarget as HTMLElement;
	const rect = opener.getBoundingClientRect();

	return { x: rect.right, y: rect.bottom + 2, opener };
}

/** Says whether a press or scroll should close the popup, where its button closes it by itself. */
function isPressOutside(event: Event, popup: HTMLElement | undefined, opener: HTMLElement) {
	const target = event.target as Node;
	if (popup?.contains(target)) return false;

	return !(event.type === 'pointerdown' && opener.contains(target));
}

/** Shows a popup above everything, and gets the box of the sheet it has to stay inside. */
function showOverSheet(node: HTMLElement, opener: HTMLElement): DOMRect {
	if (!node.matches(':popover-open')) node.showPopover();

	return (opener.closest('.application') ?? document.body).getBoundingClientRect();
}

// ----------------------------------------------
// Types
// ----------------------------------------------
interface Anchor {
	x: number;
	y: number;
	opener: HTMLElement;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { type Anchor, getButtonAnchor, isPressOutside, showOverSheet };
