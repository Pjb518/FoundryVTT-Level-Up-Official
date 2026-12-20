import path from 'node:path';

import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';
import { toPosixPath } from '#moduleMigration/shared/toPosixPath.mjs';
import { guessDocumentType } from '#validation/targets/guessDocumentType.mjs';
import { listJsonFiles } from '#validation/targets/listJsonFiles.mjs';

export function readJsonFolderPacks(targetPath) {
	const packName = path.basename(targetPath);
	const baseFolder = path.dirname(targetPath);
	const documents = listJsonFiles(targetPath).map((filePath) => ({
		file: toPosixPath(path.relative(baseFolder, filePath)),
		doc: readJsonFile(filePath),
	}));
	const packType = guessDocumentType(documents[0]?.doc);
	return { packageIds: [], packs: [{ packName, packType, documents }] };
}
