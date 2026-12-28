/** Says how many countdown dice a hacking Maneuver costs, or nothing when it costs none. */
function getDiceText(item: any): string {
	const count = item.type === 'hacking' ? item.system.diceCost : 0;
	if (!count) return '';

	return count === 1
		? _loc('A5E.hackingPage.oneDie')
		: _loc('A5E.hackingPage.dice', { count } as Record<string, any>);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getDiceText };
