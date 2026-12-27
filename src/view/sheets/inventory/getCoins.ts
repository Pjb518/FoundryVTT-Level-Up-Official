/** Gets the coins this world counts, each as its key and name. */
function getCoins(): [string, string][] {
	if (game.settings.get('a5e', 'useCredits')) return [['cr', 'credits']];

	return [
		['pp', 'platinum'],
		['gp', 'gold'],
		['ep', 'electrum'],
		['sp', 'silver'],
		['cp', 'copper'],
	];
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getCoins };
