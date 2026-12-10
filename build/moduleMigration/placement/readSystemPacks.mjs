import path from 'node:path';

import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { readJsonFile } from '#moduleMigration/shared/readJsonFile.mjs';

export function readSystemPacks() {
	const systemJson = readJsonFile(projectPaths.systemJson);
	return new Map(
		systemJson.packs.map((pack) => [
			path.basename(pack.path).split('.')[0],
			{ packName: pack.name, documentType: pack.type },
		]),
	);
}
