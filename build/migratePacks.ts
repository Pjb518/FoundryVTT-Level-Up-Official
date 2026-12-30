import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

import { MigrationList } from '../src/migration/MigrationList.ts';
import {
	type MigrationFailure,
	MigrationRunnerCompendium,
} from '../src/migration/runner/compendiumRunner.ts';
import * as utils from './helpers.mjs';

// ---------------------------------------------------
//             Setup Foundry utils
// ---------------------------------------------------
globalThis.foundry = {
	// @ts-expect-error
	utils: {
		deepClone: utils.deepClone,
		duplicate: utils.deepClone,
		expandObject: utils.expandObject,
		flattenObject: utils.flattenObject,
		getProperty: utils.getProperty,
		getType: utils.getType,
		isEmpty: utils.isEmpty$1,
		mergeObject: utils.mergeObject,
		objectsEqual: utils.objectsEqual,
		setProperty: utils.setProperty,
		randomID: utils.randomID,
	},
};

// Load condition definitions from disk, since vite doesn't inline them here
const conditionDir = url.fileURLToPath(new URL('../packs/conditions', import.meta.url));

// @ts-expect-error
globalThis.CONDITION_SOURCES = fs
	.globSync(`${conditionDir}/*.json`)
	.map((file) => JSON.parse(fs.readFileSync(file, 'utf-8')));

// ---------------------------------------------------
//
// ---------------------------------------------------

console.log('[INFO] - Starting migration process.');

console.log('[INFO] - Getting Files...');
// Data paths setup
const dirName = url.fileURLToPath(new URL('.', import.meta.url));
const dataPath = path.resolve(dirName, '../packs');
const dirPaths = fs
	.readdirSync(dataPath)
	.map((name) => path.resolve(dirName, dataPath, name))
	.filter((name) => !name.endsWith('json'));

// Create migration runner
const CURRENT_VERSION = MigrationRunnerCompendium.LATEST_MIGRATION_VERSION;

// Passes all migrations past the baseline, the runner picks what each file is missing
const migrationList = MigrationList.constructFromVersion(
	MigrationRunnerCompendium.PACK_BASELINE_VERSION,
);

const migrationRunner = new MigrationRunnerCompendium(migrationList);

console.log(`[INFO] - Migrating to version ${CURRENT_VERSION}...`);

const failures: MigrationFailure[] = [];

for (const dirPath of dirPaths) {
	console.log(`[INFO] - Running Migration for ${dirPath.split('\\').at(-1)}...`);
	failures.push(...(await migrationRunner.runMigration(dirPath)));
}

if (failures.length > 0) {
	console.error(`[ERROR] - ${failures.length} file(s) failed to migrate:`);
	for (const { filePath, error } of failures) console.error(`  - ${filePath}: ${error}`);
	process.exitCode = 1;
} else {
	console.log(`[INFO] - Successfully Migrated to version ${CURRENT_VERSION}.`);
}
