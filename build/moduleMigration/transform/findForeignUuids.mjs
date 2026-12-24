import { forEachString } from '#moduleMigration/shared/forEachString.mjs';

export function findForeignUuids(document, moduleId) {
	const unresolvedModuleUuids = new Set();
	const otherModuleUuids = new Set();
	const uuidPattern = /@Compendium\[[^\]]+\]|Compendium\.[\w-]+\.[\w-]+\.[\w.]+/g;

	forEachString(structuredClone(document), (text) => {
		for (const [reference] of text.matchAll(uuidPattern)) {
			const sourceId = reference.startsWith('@Compendium[')
				? reference.slice('@Compendium['.length).split('.')[0]
				: reference.split('.')[1];
			if (sourceId === moduleId) unresolvedModuleUuids.add(reference);
			else if (sourceId !== 'a5e') otherModuleUuids.add(reference);
		}
		return text;
	});

	return {
		unresolvedModuleUuids: [...unresolvedModuleUuids],
		otherModuleUuids: [...otherModuleUuids],
	};
}
