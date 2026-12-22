import { findReferenceProblem } from '#validation/checks/formulas/findReferenceProblem.mjs';

function findSimilarSlug(resourceSlug, resourceSlugs) {
	const squash = (text) => text.replace(/[^a-z0-9]/gi, '').toLowerCase();
	const squashedSlug = squash(resourceSlug);
	return [...resourceSlugs.keys()].find((slug) => squash(slug) === squashedSlug) ?? null;
}

export function suggestReferenceFix(reference, context, options) {
	const isValid = (candidate) => findReferenceProblem(candidate, context, options) === null;

	const minusMatch = reference.match(/^(.+?)-(\d+)$/);
	if (minusMatch && isValid(minusMatch[1])) {
		return `Foundry reads the "-${minusMatch[2]}" as part of the name; write "@${minusMatch[1]} - ${minusMatch[2]}".`;
	}
	const withoutTrailingDot = reference.replace(/\.+$/, '');
	if (reference.endsWith('.') && isValid(withoutTrailingDot)) {
		return `Drop the trailing ".": "@${withoutTrailingDot}".`;
	}
	if (reference.startsWith('system.') && isValid(reference.slice(7))) {
		return `Roll data has no "system." prefix: "@${reference.slice(7)}".`;
	}
	const resourcesSlug = reference.split('.')[1];
	if (reference.startsWith('resources.') && isValid(`resource.${resourcesSlug}`)) {
		return `Use "@resource.${resourcesSlug}".`;
	}
	if (isValid(`attributes.${reference}`)) return `Did you mean "@attributes.${reference}"?`;
	if (reference !== reference.toLowerCase() && isValid(reference.toLowerCase())) {
		return `References are case-sensitive: "@${reference.toLowerCase()}".`;
	}

	const resourceSlug =
		reference.match(/^(?:resource|classResources)\.(.+)$/)?.[1] ??
		(reference.includes('.') ? null : reference);
	if (
		resourceSlug &&
		!reference.startsWith('resource.') &&
		context.resourceSlugs.has(resourceSlug)
	) {
		return `Did you mean "@resource.${resourceSlug}"?`;
	}
	if (reference.startsWith('resource.')) {
		const similarSlug = findSimilarSlug(reference.slice(9), context.resourceSlugs);
		if (similarSlug) return `Did you mean "@resource.${similarSlug}"?`;
	}
	return '';
}
