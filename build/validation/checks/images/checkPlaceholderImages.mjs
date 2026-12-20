import { listItemImageSlots } from '#validation/checks/images/listItemImageSlots.mjs';
import { placeholderImage } from '#validation/checks/images/placeholderImage.mjs';
import { shouldWarnAboutPlaceholderImages } from '#validation/checks/images/shouldWarnAboutPlaceholderImages.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

function checkItemImages(item, pathPrefix) {
	const findings = [];
	const hasPlaceholderImage = item.img === placeholderImage;
	const canCopyItemImage = Boolean(item.img) && !hasPlaceholderImage;

	if (hasPlaceholderImage) {
		findings.push({
			severity: 'warn',
			rule: 'image-placeholder',
			path: `${pathPrefix}img`,
			message: `"${item.name}" uses the placeholder image ${placeholderImage}.`,
		});
	}

	for (const { owner, label, path } of listItemImageSlots(item, pathPrefix)) {
		if (owner.img !== placeholderImage) continue;
		if (canCopyItemImage) {
			owner.img = item.img;
			findings.push({
				severity: 'fixed',
				rule: 'image-placeholder',
				path,
				message: `The ${label} on "${item.name}" used the placeholder image; set it to the item's image ${item.img}.`,
			});
		} else {
			findings.push({
				severity: 'warn',
				rule: 'image-placeholder',
				path,
				message: `The ${label} on "${item.name}" uses the placeholder image ${placeholderImage}.`,
			});
		}
	}

	return findings;
}

export function checkPlaceholderImages(doc) {
	return listDocumentItems(doc)
		.filter(({ item }) => item && typeof item === 'object')
		.flatMap(({ item, pathPrefix }) => checkItemImages(item, pathPrefix))
		.filter((finding) => shouldWarnAboutPlaceholderImages || finding.severity !== 'warn');
}
