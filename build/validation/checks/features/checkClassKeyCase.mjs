import { listDocumentItems } from '#validation/shared/listDocumentItems.mjs';

function lowercaseFirstLetter(classKey) {
	return classKey.charAt(0).toLowerCase() + classKey.slice(1);
}

function startsWithUppercase(classKey) {
	return (
		typeof classKey === 'string' &&
		/^[^a-z]/.test(classKey) &&
		classKey !== lowercaseFirstLetter(classKey)
	);
}

function createFix(itemName, path, classKey) {
	return {
		severity: 'fixed',
		rule: 'feature-classes-case',
		path,
		message: `Class key "${classKey}" on "${itemName}" must start with a lowercase letter; changed it to "${lowercaseFirstLetter(classKey)}".`,
	};
}

export function checkClassKeyCase(doc) {
	const findings = [];
	for (const { item, pathPrefix } of listDocumentItems(doc)) {
		const system = item?.system;
		const classesPath = `${pathPrefix}system.classes`;
		if (startsWithUppercase(system?.classes)) {
			findings.push(createFix(item.name, classesPath, system.classes));
			system.classes = lowercaseFirstLetter(system.classes);
		} else if (Array.isArray(system?.classes)) {
			system.classes.forEach((classKey, index) => {
				if (!startsWithUppercase(classKey)) return;
				findings.push(createFix(item.name, `${classesPath}[${index}]`, classKey));
				system.classes[index] = lowercaseFirstLetter(classKey);
			});
		}
	}
	return findings;
}
