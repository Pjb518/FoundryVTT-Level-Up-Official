import fs from 'node:fs';

export function readJsonFile(filePath) {
	return JSON.parse(fs.readFileSync(filePath, { encoding: 'utf-8' }));
}
