/** Names the parts of a sheet a player can fold, so pages and "Go to" agree on them. */

function getFoldKey(uuid: string, page: string, ...parts: string[]): string {
	return [uuid, page, ...parts].join('|');
}

/** Names one group of a list page, where spells are grouped by level. */
function getGroupFoldKey(uuid: string, page: string, group: string | number): string {
	return getFoldKey(uuid, page, `${page === 'spells' ? 'level' : 'group'}:${group}`);
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getFoldKey, getGroupFoldKey };
