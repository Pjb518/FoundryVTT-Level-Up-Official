import { listIdsJsonEntries } from '#validation/checks/ids/listIdsJsonEntries.mjs';
import { createFinding } from '#validation/createFinding.mjs';

export function checkIdsJsonDuplicates(idsJson) {
	const keyPathsById = new Map();
	for (const { id, keyPath } of listIdsJsonEntries(idsJson)) {
		if (!keyPathsById.has(id)) keyPathsById.set(id, []);
		keyPathsById.get(id).push(keyPath);
	}

	return [...keyPathsById]
		.filter(([, keyPaths]) => keyPaths.length > 1)
		.map(([id, keyPaths]) => {
			const finding = {
				severity: 'error',
				rule: 'ids-json-duplicate',
				path: keyPaths[0],
				message: `Id "${id}" is recorded ${keyPaths.length} times in ids.json: ${keyPaths.join(', ')}.`,
			};
			return createFinding(finding, 'idsJson', 'ids.json', 'packs/ids.json');
		});
}
