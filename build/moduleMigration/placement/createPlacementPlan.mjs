import { createFileName } from '#moduleMigration/placement/createFileName.mjs';
import { findClassFeatureFolder } from '#moduleMigration/placement/findClassFeatureFolder.mjs';
import { findClassFolder } from '#moduleMigration/placement/findClassFolder.mjs';
import { findTargetPack } from '#moduleMigration/placement/findTargetPack.mjs';

export function createPlacementPlan(moduleDocuments, placementContext) {
	const placements = [];
	const unplacedDocuments = [];

	const findLocation = (moduleDocument) => {
		const override = placementContext.placementOverrides[moduleDocument.moduleUuid];
		if (override) {
			const [packFolder, ...directoryParts] = override.split('/').filter(Boolean);
			return { packFolder, directoryParts, classSlug: null };
		}

		const packFolder = findTargetPack(moduleDocument, placementContext.systemPacks);
		if (!packFolder) return { reason: 'no system pack holds this document type' };

		const { document } = moduleDocument;
		if (packFolder === 'archetypes') {
			const classFolder = findClassFolder(document.system?.class, placementContext);
			if (!classFolder) return { reason: 'the archetype has no class set' };
			return { packFolder, directoryParts: [classFolder], classSlug: null };
		}

		if (packFolder === 'classFeatures') {
			const classFeatureFolder = findClassFeatureFolder(moduleDocument, placementContext);
			if (!classFeatureFolder) {
				return {
					reason: 'no class or archetype grants this feature, and no module folder names one',
				};
			}
			return { packFolder, ...classFeatureFolder };
		}

		return { packFolder, directoryParts: [], classSlug: null };
	};

	for (const moduleDocument of moduleDocuments) {
		const location = findLocation(moduleDocument);
		if (location.reason) {
			unplacedDocuments.push({
				moduleUuid: moduleDocument.moduleUuid,
				name: moduleDocument.document.name,
				reason: location.reason,
			});
			continue;
		}

		if (
			!placementContext.systemPacks.has(location.packFolder) ||
			location.packFolder.startsWith('dnd5e-')
		) {
			unplacedDocuments.push({
				moduleUuid: moduleDocument.moduleUuid,
				name: moduleDocument.document.name,
				reason: `"${location.packFolder}" is not a usable system pack`,
			});
			continue;
		}

		placements.push({
			moduleDocument,
			packFolder: location.packFolder,
			directoryParts: location.directoryParts,
			fileName: createFileName(moduleDocument.document.name),
			classSlug: location.classSlug,
		});
	}

	return { placements, unplacedDocuments };
}
