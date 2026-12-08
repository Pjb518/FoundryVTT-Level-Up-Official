import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { parseArgs } from 'node:util';
import IdBuilder from './lib/IdBuilder.mjs';
import Pack from './lib/Pack.mjs';

// npm run build:compendia -- --validate
const { values: args } = parseArgs({
	options: { validate: { type: 'boolean', default: false } },
});

if (args.validate) {
	const { default: Validator } = await import('./lib/Validator.mjs');
	const ok = new Validator().run();
	process.exitCode = ok ? 0 : 1;
} else {
	await build();
}

async function build() {
	console.log('[INFO] - Starting build process.');

	const dirName = url.fileURLToPath(new URL('.', import.meta.url));
	const dataPath = path.resolve(dirName, '../packs');
	const dirPaths = fs.readdirSync(dataPath).map((name) => path.resolve(dirName, dataPath, name));

	console.log('[INFO] - Validating and Updating document ids.');
	const idBuilder = new IdBuilder();
	idBuilder.loadIds();

	console.log(`[INFO] - Loading ${dirPaths.length - 1} packs.`);
	const packs = dirPaths.reduce((acc, pack) => {
		if (pack.endsWith('json')) return acc;
		acc.push(Pack.loadJSONFiles(pack));
		return acc;
	}, []);

	console.log(`[INFO] - Loaded ${packs.length} packs.`);

	const counts = await Promise.all(packs.map((p) => p.saveAsPack()));
	const totalCount = counts.reduce((acc, curr) => acc + curr, 0);

	console.log(
		`[INFO] - Successfully built ${counts.length} packs with a total of ${totalCount} documents.`,
	);
	console.log(`[INFO] - ${idBuilder.summary}`);
}
