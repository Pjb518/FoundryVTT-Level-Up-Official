import path from 'node:path';

export function isInsideFolder(childPath, folderPath) {
	const relativePath = path.relative(folderPath, childPath);
	return relativePath === '' || (!relativePath.startsWith('..') && !path.isAbsolute(relativePath));
}
