import { isRowOpen, setRowOpen } from '#stores/rowPreferences.svelte.ts';

import { getHiddenBlocks } from './getNotesPage.ts';

/** Lets each heading of a shown text fold what is under it, remembered per player. */
function foldHeadings(node: HTMLElement, key: string) {
	const blocks = [...node.children] as HTMLElement[];
	const levels = blocks.map((block) => Number(/^H([1-4])$/.exec(block.tagName)?.[1] ?? 0));
	const seen: Record<string, number> = {};

	const keys = blocks.map((block, index) => {
		if (!levels[index]) return '';

		const name = block.textContent?.trim() ?? '';
		seen[name] = (seen[name] ?? 0) + 1;
		return `${key}|heading:${name}:${seen[name]}`;
	});

	// Keeps the state here too, as saving the setting takes a moment.
	const folded = keys.map((headingKey) => !!headingKey && !isRowOpen(headingKey, true));

	const buttons = blocks.map((block, index) => {
		if (!levels[index]) return null;

		const button = document.createElement('button');
		const label = _loc('A5E.notesPage.foldHeading', { name: block.textContent?.trim() ?? '' });

		button.type = 'button';
		button.className = 'a5e-note__fold';
		button.ariaLabel = label;
		button.innerHTML = '<i class="fa-solid fa-chevron-down" inert></i>';
		button.addEventListener('click', () => {
			folded[index] = !folded[index];
			void setRowOpen(keys[index], !folded[index]);
			apply();
		});

		block.prepend(button);
		return button;
	});

	function apply() {
		const hidden = getHiddenBlocks(levels, folded);

		blocks.forEach((block, index) => {
			block.hidden = hidden[index];
			buttons[index]?.setAttribute('aria-expanded', String(!folded[index]));
		});
	}

	apply();
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { foldHeadings };
