import CharacterSheetComponent from '#view/sheets/character/CharacterSheet.svelte';
import LimitedWindow from '#view/sheets/frame/LimitedWindow.svelte';

import ActorSheet from './ActorSheet.svelte.ts';

/** The reworked Character sheet. It shares drag, drop and header behavior with the old one. */
export default class CharacterSheet extends ActorSheet {
	static override rootComponent = CharacterSheetComponent;
	static override limitedComponent = LimitedWindow;

	static override DEFAULT_OPTIONS = {
		...ActorSheet.DEFAULT_OPTIONS,
		classes: ['actor', 'a5e-sheet', 'a5e-sheet--actor', 'a5e-framed-sheet'],
	};
}
