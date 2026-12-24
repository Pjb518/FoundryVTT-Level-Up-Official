import { findTranslationPrefix } from '#moduleMigration/indexConfig/findTranslationPrefix.mjs';
import { findConstObjectOpenIndex } from '#moduleMigration/objectLiteral/findConstObjectOpenIndex.mjs';
import { findObjectLiteral } from '#moduleMigration/objectLiteral/findObjectLiteral.mjs';
import { insertObjectEntry } from '#moduleMigration/objectLiteral/insertObjectEntry.mjs';
import { insertTranslation } from '#moduleMigration/objectLiteral/insertTranslation.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

export function applyEntryEdit(editedFiles, edit) {
	const text = editedFiles.read(edit.file);
	const openIndex = findConstObjectOpenIndex(text, edit.constName);
	if (openIndex === -1) return { status: 'failed', reason: `const ${edit.constName} not found` };

	const objectLiteral = findObjectLiteral(text, openIndex, edit.objectPath);
	if (!objectLiteral) return { status: 'failed', reason: 'parent object not found' };
	if (objectLiteral.entries.some((entry) => entry.key === edit.key))
		return { status: 'alreadyPresent' };

	let { translationKey } = edit;
	if (!translationKey && edit.translationLabel !== undefined && edit.translationLabel !== null) {
		const parentObject = findObjectLiteral(text, openIndex, edit.objectPath.slice(0, -1));
		const prefix =
			findTranslationPrefix(text, objectLiteral) ?? findTranslationPrefix(text, parentObject);
		if (!prefix) return { status: 'failed', reason: 'no translation key pattern to copy' };
		translationKey = `${prefix}.${edit.key}`;
	}

	const valueText = edit.valueText ?? `'${translationKey}'`;
	editedFiles.write(edit.file, insertObjectEntry(text, objectLiteral, edit.key, valueText));

	if (!translationKey || edit.translationLabel === undefined || edit.translationLabel === null) {
		return { status: 'added' };
	}

	const translation = insertTranslation(
		editedFiles.read(projectPaths.englishTranslations),
		translationKey,
		edit.translationLabel,
	);
	editedFiles.write(projectPaths.englishTranslations, translation.text);
	return { status: 'added', translationKey, translationStatus: translation.status };
}
