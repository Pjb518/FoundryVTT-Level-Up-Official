import path from 'node:path';

export function toPosixPath(filePath) {
	return filePath.split(path.sep).join('/');
}
