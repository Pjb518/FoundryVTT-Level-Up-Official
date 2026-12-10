import slugify from '#build/lib/slugify.mjs';

export function readClassSlug(classDocument) {
	return classDocument.system?.slug || slugify(classDocument.name, { strict: true });
}
