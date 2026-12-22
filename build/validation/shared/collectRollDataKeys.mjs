import { slugify } from '#build/helpers.mjs';
import { readClassSlug } from '#moduleMigration/shared/readClassSlug.mjs';
import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

export function collectRollDataKeys(documentsByPack, configClassKeys) {
	const resourceSlugs = new Map();
	const classSlugs = new Set([...configClassKeys].map((classKey) => classKey.toLowerCase()));

	for (const documents of documentsByPack.values()) {
		for (const { file, doc } of documents) {
			for (const { item, pathPrefix } of listDocumentItems(doc)) {
				if (item?.type === 'class') classSlugs.add(readClassSlug(item));

				for (const [grantId, grant] of Object.entries(item?.system?.grants ?? {})) {
					if (grant?.grantType !== 'resource') continue;
					const resourceSlug = grant.config?.slug || slugify(grant.name, { strict: true });
					if (!resourceSlug) continue;
					if (!resourceSlugs.has(resourceSlug)) resourceSlugs.set(resourceSlug, []);
					resourceSlugs.get(resourceSlug).push({
						file,
						path: `${pathPrefix}system.grants.${grantId}`,
						name: grant.name,
						type: grant.config?.type,
					});
				}
			}
		}
	}

	return { resourceSlugs, classSlugs };
}
