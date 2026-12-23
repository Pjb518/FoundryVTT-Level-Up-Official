import { createActorRollDataShape } from '#validation/checks/formulas/createActorRollDataShape.mjs';
import { followRollDataPath } from '#validation/checks/formulas/followRollDataPath.mjs';
import { rollDataShapes } from '#validation/checks/formulas/rollDataShapes.mjs';

function findOriginalProblem(restParts, options) {
	if (!options.allowsOriginal) {
		return '@original only works in ability, movement, senses and skill bonus grants';
	}
	return restParts.length ? '@original is a number and has no properties' : null;
}

function findResourcesProblem(restParts, context) {
	const [resourceSlug] = restParts;
	if (!resourceSlug) return '@resources is an object';
	if (!context.resourceSlugs.has(resourceSlug)) {
		return `no resource grant creates the slug "${resourceSlug}"`;
	}
	if (restParts.length === 1) {
		return `@resources.${resourceSlug} is the whole resource object, not its value`;
	}
	return followRollDataPath(
		rollDataShapes.resource,
		restParts.slice(1),
		`resources.${resourceSlug}`,
	);
}

export function findReferenceProblem(reference, context, options, isNested = false) {
	const pathParts = reference.split('.');
	if (pathParts.some((part) => part === '')) {
		return 'it has an empty part (a doubled or trailing ".")';
	}

	const [head, ...restParts] = pathParts;
	if (head === 'original') return findOriginalProblem(restParts, options);
	if (head === 'target' && !isNested) {
		if (!restParts.length) return '@target is an actor, not a value';
		const targetOptions = { ...options, allowsOriginal: false };
		return findReferenceProblem(restParts.join('.'), context, targetOptions, true);
	}
	if (head === 'item' && !isNested)
		return followRollDataPath(rollDataShapes.item, restParts, 'item');
	if (head === 'resource') {
		if (restParts.length !== 1) return '@resource.<slug> takes exactly one slug';
		if (!context.resourceSlugs.has(restParts[0])) {
			return `no resource grant creates the slug "${restParts[0]}"`;
		}
		return null;
	}
	if (head === 'resources') return findResourcesProblem(restParts, context);
	if (head === 'classes') {
		if (!restParts.length) return '@classes is an object';
		if (!context.classSlugs.has(restParts[0])) return `"${restParts[0]}" is not a class slug`;
		return followRollDataPath(rollDataShapes.class, restParts.slice(1), `classes.${restParts[0]}`);
	}
	return followRollDataPath(createActorRollDataShape(context), pathParts, '');
}
