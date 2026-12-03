import { CompendiumBrowser } from '#view/dialogs/initializers/CompendiumBrowser.svelte.ts';
import renderPartyViewer from './hooks/renderPartyViewer.ts';
import { SystemSettings } from './settings/SystemSettings.svelte.ts';
import { ThemeSettings } from './settings/ThemeSettings.svelte.ts';
import { toggleItemControls } from './stores/itemControlsStore.svelte.ts';

export function registerKeybindings() {
	game.keybindings.register('a5e', 'party-sheet-open-close', {
		name: 'Open/Close Party Sheet',
		editable: [{ key: 'KeyP' }],
		onDown: () => {
			// if (
			// 	!game.user.isGM &&
			// 	//@ts-expect-error
			// 	!game.settings.get('a5e', 'playersCanAccessPartyViewer')
			// ) {
			// 	return;
			// }

			// renderPartyViewer(true);

			const parties = game.actors.filter((a) => a.type === 'party');
			if (!parties.length) return;

			if (game.user.isGM) {
				parties.at(0)?.sheet?.render({ force: true });
			}

			// Find party sheet
			const char = game.user.character;
			if (!char) return;

			const party = parties.find((p) => p.system.details.members.has(char.uuid));
			if (!party) return;
			party.sheet?.render({ force: true });
		},
	});

	game.keybindings.register('a5e', 'system-settings-open-close', {
		name: 'Open/Close System Settings',
		editable: [{ key: 'KeyS', modifiers: ['ALT'] }],
		onDown: () => {
			new SystemSettings().render(true);
		},
	});

	game.keybindings.register('a5e', 'compendium-browser-open-close', {
		name: 'Open/Close Compendium Browser',
		editable: [{ key: 'KeyC', modifiers: ['ALT'] }],
		onDown: () => {
			new CompendiumBrowser().render(true);
		},
	});

	game.keybindings.register('a5e', 'item-controls-toggle', {
		name: 'Toggle Item Controls',
		hint: 'Show or hide the quick action menu.',
		editable: [{ key: 'KeyE', modifiers: ['ALT'] }],
		onDown: () => {
			toggleItemControls();
			return true;
		},
	});

	game.keybindings.register('a5e', 'theme-settings-open-close', {
		name: 'Open/Close System Theme Settings',
		editable: [{ key: 'KeyS', modifiers: ['ALT', 'SHIFT'] }],
		onDown: () => {
			new ThemeSettings().render(true);
		},
	});
}
