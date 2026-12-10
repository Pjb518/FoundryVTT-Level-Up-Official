import { toCamelCase } from '#moduleMigration/placement/toCamelCase.mjs';

export function findClassFolder(classSlug, placementContext) {
	if (!classSlug || typeof classSlug !== 'string') return null;

	const moduleClass = placementContext.moduleClassesBySlug.get(classSlug);
	const override =
		placementContext.classFolderOverrides[classSlug] ??
		placementContext.classFolderOverrides[moduleClass?.document.name];
	if (override) return override;

	const candidateNames = new Set([classSlug.toLowerCase(), toCamelCase(classSlug).toLowerCase()]);
	const existingFolder = placementContext.existingClassFolders.find((folderName) =>
		candidateNames.has(folderName.toLowerCase()),
	);
	if (existingFolder) return existingFolder;

	return toCamelCase(moduleClass?.document.name ?? classSlug);
}
