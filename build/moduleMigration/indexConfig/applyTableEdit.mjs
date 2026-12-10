import { insertObjectEntry } from '#moduleMigration/objectLiteral/insertObjectEntry.mjs';
import { readLineIndent } from '#moduleMigration/objectLiteral/readLineIndent.mjs';
import { readObjectLiteral } from '#moduleMigration/objectLiteral/readObjectLiteral.mjs';

export function applyTableEdit(editedFiles, edit) {
	let text = editedFiles.read(edit.file);
	if (new RegExp(`const\\s+${edit.constName}\\b`).test(text)) return { status: 'alreadyPresent' };

	const anchorIndex = text.indexOf('const casterProgression');
	if (anchorIndex === -1) return { status: 'failed', reason: 'const casterProgression not found' };

	const lineStart = text.lastIndexOf('\n', anchorIndex) + 1;
	const indent = readLineIndent(text, anchorIndex);
	const tableText = `${indent}const ${edit.constName} = ${edit.valueText.replaceAll('\n', `\n${indent}`)};\n\n`;
	text = `${text.slice(0, lineStart)}${tableText}${text.slice(lineStart)}`;

	const returnIndex = text.lastIndexOf('return {');
	if (returnIndex !== -1) {
		const returnObject = readObjectLiteral(text, returnIndex + 'return '.length);
		text = insertObjectEntry(text, returnObject, edit.constName, null);
	}

	editedFiles.write(edit.file, text);
	return { status: 'added' };
}
