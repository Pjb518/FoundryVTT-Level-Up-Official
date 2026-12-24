import path from 'node:path';

import { applyEntryEdit } from '#moduleMigration/indexConfig/applyEntryEdit.mjs';
import { applyTableEdit } from '#moduleMigration/indexConfig/applyTableEdit.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';

export function applyConfigEdits(editedFiles, edits) {
	return edits.map((edit) => {
		const result =
			edit.kind === 'table' ? applyTableEdit(editedFiles, edit) : applyEntryEdit(editedFiles, edit);
		const target = [edit.constName, ...(edit.objectPath ?? []), edit.key].filter(Boolean).join('.');
		return {
			file: toPosixPath(path.relative(projectPaths.root, edit.file)),
			target,
			...result,
		};
	});
}
