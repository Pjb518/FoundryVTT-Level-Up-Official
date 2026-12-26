/**
 * Gets a slug that no other resource uses, numbering the wanted one if it is taken.
 *
 * A resource keeps its own slug, given as `current`.
 */
function getUnusedResourceSlug(resources: object, wanted: string, current?: string): string {
	const base = wanted || 'resource';
	let slug = base;

	for (let number = 2; slug !== current && slug in resources; number++) {
		slug = `${base}-${number}`;
	}

	return slug;
}

// ----------------------------------------------
// Exports
// ----------------------------------------------
export { getUnusedResourceSlug };
