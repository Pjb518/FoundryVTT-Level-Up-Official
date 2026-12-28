/** Gets the coins this world counts, each as its key and name, highest first. */
function getCoins(): [string, string][] {
	const useCredits = game.settings.get('a5e', 'useCredits');
	const keys = useCredits ? (['cr'] as const) : (['pp', 'gp', 'ep', 'sp', 'cp'] as const);

	return keys.map((key): [string, string] => [key, CONFIG.A5E.currencyDenominations[key]]);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getCoins };
