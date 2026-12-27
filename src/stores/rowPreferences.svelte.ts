/** Counts setting changes, so open sheets read the settings again. */
let changes = $state(0);

function onRowPreferenceChange() {
	changes += 1;
}

function showRowButtons(): boolean {
	changes;
	return game.settings.get('a5e', 'showRowButtons') as boolean;
}

/** Reads whether this player left a part of a sheet open. */
function isRowOpen(key: string, fallback: boolean): boolean {
	changes;
	return (game.settings.get('a5e', 'openRows') as Record<string, boolean>)[key] ?? fallback;
}

async function setRowOpen(key: string, open: boolean) {
	const stored = game.settings.get('a5e', 'openRows') as Record<string, boolean>;
	await game.settings.set('a5e', 'openRows', { ...stored, [key]: open });
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { isRowOpen, onRowPreferenceChange, setRowOpen, showRowButtons };
