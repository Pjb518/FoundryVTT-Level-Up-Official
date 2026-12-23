import { isBlankDescription } from '#validation/checks/descriptions/isBlankDescription.mjs';
import { isEquipmentBundle } from '#validation/checks/descriptions/isEquipmentBundle.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

const packsWithoutDescriptions = new Set(['monsterFeatures']);

export function checkEmptyDescriptions(doc, context) {
	if (context.packType !== 'Item' || packsWithoutDescriptions.has(context.packFolder)) return [];
	return listDocumentItems(doc)
		.filter(({ item }) => item?.system && !isEquipmentBundle(item))
		.filter(({ item }) => isBlankDescription(item.system.description))
		.map(({ item, pathPrefix }) => ({
			severity: 'warn',
			rule: 'description-empty',
			path: `${pathPrefix}system.description`,
			message: `"${item.name}" has an empty description.`,
		}));
}
