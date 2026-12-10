import fs from 'node:fs';

export function listSubfolders(folderPath) {
	if (!fs.existsSync(folderPath)) return [];
	return fs
		.readdirSync(folderPath, { withFileTypes: true })
		.filter((entry) => entry.isDirectory())
		.map((entry) => entry.name);
}
