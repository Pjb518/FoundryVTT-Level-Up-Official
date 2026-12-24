import fs from 'node:fs';

import * as helpers from '#build/helpers.mjs';
import { MigrationList } from '#migration/MigrationList.ts';
import { MigrationRunnerCompendium } from '#migration/runner/compendiumRunner.ts';
import { findConstObjectOpenIndex } from '#moduleMigration/objectLiteral/findConstObjectOpenIndex.mjs';
import { findObjectLiteral } from '#moduleMigration/objectLiteral/findObjectLiteral.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';

globalThis.foundry = {
	// @ts-expect-error
	utils: {
		deepClone: helpers.deepClone,
		duplicate: helpers.deepClone,
		expandObject: helpers.expandObject,
		flattenObject: helpers.flattenObject,
		getProperty: helpers.getProperty,
		getType: helpers.getType,
		isEmpty: helpers.isEmpty$1,
		mergeObject: helpers.mergeObject,
		objectsEqual: helpers.objectsEqual,
		setProperty: helpers.setProperty,
		randomID: helpers.randomID,
	},
};

const mainConfigText = fs.readFileSync(projectPaths.mainConfig, { encoding: 'utf-8' });
const readConfigKeys = (constName: string) => {
	const objectLiteral = findObjectLiteral(
		mainConfigText,
		findConstObjectOpenIndex(mainConfigText, constName),
		[],
	);
	return Object.fromEntries(objectLiteral.entries.map(({ key }: { key: string }) => [key, key]));
};

// oxfmt-ignore
// @ts-expect-error
globalThis.CONFIG = { A5E: { abilities: readConfigKeys('abilities'), skills: readConfigKeys('skills') } };

const [documentsPath] = process.argv.slice(2);
const documents: Record<string, any>[] = JSON.parse(
	fs.readFileSync(documentsPath, { encoding: 'utf-8' }),
);
const migratedDocuments: Record<string, any>[] = [];
const FIRST_MIGRATION_AFTER_V1 = 0.02;

for (const document of documents) {
	const recordedVersion =
		Number(document.system?.migrationData?.version) || FIRST_MIGRATION_AFTER_V1;
	const runner = new MigrationRunnerCompendium(MigrationList.constructFromVersion(recordedVersion));
	migratedDocuments.push(await runner.getUpdatedSource(document));
}

fs.writeFileSync(documentsPath, JSON.stringify(migratedDocuments), { encoding: 'utf-8' });
