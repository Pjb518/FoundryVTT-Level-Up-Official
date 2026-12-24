import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

import IdBuilder from './lib/IdBuilder.mjs';
import Pack from './lib/Pack.mjs';

await build();

async function build() {
	console.log('[INFO] - Starting build process.');

	const dirName = url.fileURLToPath(new URL('.', import.meta.url));
	const dataPath = path.resolve(dirName, '../packs');
	const dirPaths = fs.readdirSync(dataPath).map((name) => path.resolve(dirName, dataPath, name));

	const packDirs = dirPaths.filter((pack) => !pack.endsWith('json'));

	console.log(`[INFO] - Loading ${packDirs.length} packs.`);
	const packs = Pack.loadJSONFiles(packDirs);

	console.log(`[INFO] - Loaded ${packs.length} packs.`);

	console.log('[INFO] - Validating and Updating document ids.');
	const idBuilder = new IdBuilder();
	idBuilder.assignIds(packs);

	const counts = await Promise.all(packs.map((p) => p.saveAsPack()));
	const totalCount = counts.reduce((acc, curr) => acc + curr, 0);

	console.log(
		`[INFO] - Successfully built ${counts.length} packs with a total of ${totalCount} documents.`,
	);
	console.log(`[INFO] - ${idBuilder.summary}`);
}
