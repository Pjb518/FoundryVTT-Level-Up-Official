import { slugify } from '#build/helpers.mjs';

export function readClassSlug(classDocument) {
	return classDocument.system?.slug || slugify(classDocument.name, { strict: true });
}
