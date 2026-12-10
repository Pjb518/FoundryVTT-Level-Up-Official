import fs from 'node:fs';

import { writePackDocument } from '#moduleMigration/write/writePackDocument.mjs';

export function writeMigratedFiles(documentChanges, editedFiles) {
	for (const { placement, document } of documentChanges.preparedDocuments) {
		writePackDocument(placement.targetRelativePath, document);
	}

	for (const { sourcePath, targetPath } of documentChanges.assetCopies) {
		if (!fs.existsSync(targetPath)) fs.copyFileSync(sourcePath, targetPath);
	}

	editedFiles.saveChangedFiles();
}
