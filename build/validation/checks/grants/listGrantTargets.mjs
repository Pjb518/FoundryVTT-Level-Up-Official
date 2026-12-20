import { listGrantListEntries } from '#validation/checks/grants/listGrantListEntries.mjs';

const expectedTypeByCollection = {
	features: 'feature',
	items: null,
	maneuvers: 'maneuver',
	spells: 'spell',
};

export function* listGrantTargets(grant, grantPath) {
	for (const [collectionKey, expectedType] of Object.entries(expectedTypeByCollection)) {
		for (const { listName, index, entry } of listGrantListEntries(grant?.config?.[collectionKey])) {
			const isObjectEntry = entry && typeof entry === 'object';
			yield {
				uuid: isObjectEntry ? entry.uuid : entry,
				path: `${grantPath}.config.${collectionKey}.${listName}[${index}]${isObjectEntry ? '.uuid' : ''}`,
				expectedType,
			};
		}
	}
}
