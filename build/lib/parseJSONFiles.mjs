import fs from 'node:fs';

/**
 * Parses every file and throws once, listing each file that fails
 * @param {string[]} files
 * @returns {Map<string, any>} parsed content keyed by file path
 */
export default function parseJSONFiles(files) {
	const parsed = new Map();
	const failures = [];

	for (const file of files) {
		try {
			parsed.set(file, JSON.parse(fs.readFileSync(file, { encoding: 'utf-8' })));
		} catch (err) {
			failures.push(`${file}: ${err.message}`);
		}
	}

	if (failures.length) {
		throw new Error(
			`[ERROR] - ${failures.length} pack file(s) failed to parse:\n${failures.join('\n')}`,
		);
	}

	return parsed;
}
