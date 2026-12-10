import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readClassSlug } from '#moduleMigration/shared/readClassSlug.mjs';

export function createClassConfigEdits(moduleDocuments) {
	const classDocuments = moduleDocuments
		.map(({ document }) => document)
		.filter((document) => document.type === 'class');

	return classDocuments.flatMap((classDocument) => {
		const slug = readClassSlug(classDocument);
		const translationKey = `A5E.characterClasses.${slug}`;
		const sharedFields = {
			kind: 'entry',
			objectPath: [],
			key: slug,
			valueText: `'${translationKey}'`,
			translationKey,
			translationLabel: classDocument.name,
		};

		return [
			{ ...sharedFields, file: projectPaths.classesConfig, constName: 'classes' },
			{ ...sharedFields, file: projectPaths.characterClassesConfig, constName: 'characterClasses' },
		];
	});
}
