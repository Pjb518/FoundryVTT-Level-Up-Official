import fs from 'node:fs';

/**
 * Reads and parses every file once, and throws once listing each file that fails
 * @param {string[]} files
 * @returns {Map<string, { text: string, json: any }>} raw text and parsed content keyed by file path
 */
export default function parseJSONFiles(files) {
	const parsed = new Map();
	const failures = [];

	for (const file of files) {
		try {
			const text = fs.readFileSync(file, { encoding: 'utf-8' });
			parsed.set(file, { text, json: JSON.parse(text) });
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
