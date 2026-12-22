import { listGrantListEntries } from '#validation/checks/grants/listGrantListEntries.mjs';

const collectionByGrantType = {
	feature: 'features',
	item: 'items',
	maneuver: 'maneuvers',
	spell: 'spells',
};

export function findEmptyGrant(grant) {
	const collectionKey = collectionByGrantType[grant?.grantType];
	if (!collectionKey || grant?.config?.selectionType === 'pool') return null;
	if (listGrantListEntries(grant?.config?.[collectionKey]).length) return null;
	return {
		collectionKey,
		deprecatedEntryCount: listGrantListEntries(grant?.[collectionKey]).length,
	};
}
