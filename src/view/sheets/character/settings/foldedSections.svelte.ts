/** Remembers, per player, which sections of the Settings page are folded. */
const STORAGE_KEY = 'a5e.settingsPage.folded';

const folded: Record<string, boolean> = $state(load());

function setFolded(id: string, isFolded: boolean) {
	folded[id] = isFolded;
	localStorage.setItem(STORAGE_KEY, JSON.stringify(folded));
}

// ----------------------------------------------
// Helpers
// ----------------------------------------------
function load(): Record<string, boolean> {
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {};
	} catch {
		return {};
	}
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { folded, setFolded };
