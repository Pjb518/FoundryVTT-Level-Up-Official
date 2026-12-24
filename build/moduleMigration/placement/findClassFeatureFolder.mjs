import { findArchetypeFolder } from '#moduleMigration/placement/findArchetypeFolder.mjs';
import { findClassFolder } from '#moduleMigration/placement/findClassFolder.mjs';
import { listModuleFolderNames } from '#moduleMigration/placement/listModuleFolderNames.mjs';
import { readClassSlug } from '#moduleMigration/shared/readClassSlug.mjs';

export function findClassFeatureFolder(moduleDocument, placementContext) {
	const { document } = moduleDocument;
	const isSameName = (first, second) =>
		first?.trim().toLowerCase() === second?.trim().toLowerCase();

	const placeUnderArchetype = (archetype) => {
		const classSlug = archetype.document.system?.class;
		const classFolder = findClassFolder(classSlug, placementContext);
		if (!classFolder) return null;
		const archetypeFolder = findArchetypeFolder(classFolder, archetype.document.name);
		return { directoryParts: [classFolder, 'archetypes', archetypeFolder], classSlug };
	};

	const placeUnderClass = (classSlug) => {
		const classFolder = findClassFolder(classSlug, placementContext);
		return classFolder ? { directoryParts: [classFolder, 'baseFeatures'], classSlug } : null;
	};

	const owner = placementContext.featureOwnersByUuid.get(moduleDocument.moduleUuid);
	if (owner?.document.type === 'archetype') return placeUnderArchetype(owner);
	if (owner?.document.type === 'class') return placeUnderClass(readClassSlug(owner.document));

	const ownClassSlug = typeof document.system?.classes === 'string' ? document.system.classes : '';
	if (document.system?.featureType === 'knack') {
		if (!ownClassSlug) return { directoryParts: ['_classless', 'knacks'], classSlug: '' };
		const classFolder = findClassFolder(ownClassSlug, placementContext);
		return { directoryParts: [classFolder, 'knacks'], classSlug: ownClassSlug };
	}

	for (const folderName of listModuleFolderNames(document.folder, placementContext.moduleFolders)) {
		const archetype = placementContext.moduleArchetypes.find((entry) =>
			isSameName(entry.document.name, folderName),
		);
		if (archetype) return placeUnderArchetype(archetype);

		for (const [classSlug, moduleClass] of placementContext.moduleClassesBySlug) {
			if (isSameName(moduleClass.document.name, folderName)) return placeUnderClass(classSlug);
		}
	}

	return null;
}
