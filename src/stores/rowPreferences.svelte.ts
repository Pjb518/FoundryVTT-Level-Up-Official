/** Counts setting changes, so open sheets read the settings again. */
let changes = $state(0);
let saving = Promise.resolve();

function onRowPreferenceChange() {
	changes += 1;
}

function showRowButtons(): boolean {
	changes;
	return game.settings.get('a5e', 'showRowButtons') as boolean;
}

function showTwoColumns(): boolean {
	changes;
	return game.settings.get('a5e', 'npcTwoColumns') as boolean;
}

/** Reads whether this player left a part of a sheet open. */
function isRowOpen(key: string, fallback: boolean): boolean {
	changes;
	return (game.settings.get('a5e', 'openRows') as Record<string, boolean>)[key] ?? fallback;
}

/** Saves one change after another, as each writes the whole list again. */
function setRowOpen(key: string, open: boolean): Promise<void> {
	const save = async () => {
		const stored = game.settings.get('a5e', 'openRows') as Record<string, boolean>;
		await game.settings.set('a5e', 'openRows', { ...stored, [key]: open });
	};

	saving = saving.then(save, save);
	return saving;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isRowOpen, onRowPreferenceChange, setRowOpen, showRowButtons, showTwoColumns };
