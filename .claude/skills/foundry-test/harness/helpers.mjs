// Page snapshots with refs, to find and click things without writing selectors
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function helpers(page, name) {
	const snapshot = () => page.ariaSnapshot({ mode: 'ai', timeout: 30000 });

	return {
		// Writes the whole tree to a file and returns its path
		async snap() {
			const file = join(tmpdir(), `foundry-snapshot-${name}.yml`);
			await writeFile(file, await snapshot());
			return file;
		},
		// Returns only the lines matching a string or regex
		async find(query, limit = 40) {
			const matches = (line) =>
				typeof query === 'string' ? line.includes(query) : line.search(query) !== -1;
			const lines = (await snapshot()).split('\n').filter(matches);
			return lines.slice(0, limit).map((line) => line.trim());
		},
		// Locator for a ref from the latest snap or find
		ref: (id) => page.locator(`aria-ref=${id}`),
	};
}
