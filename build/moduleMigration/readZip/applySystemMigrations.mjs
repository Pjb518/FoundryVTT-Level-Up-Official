import fs from 'node:fs';
import path from 'node:path';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';
import { projectPaths } from '#moduleMigration/shared/projectPaths.mjs';
import { runProjectCommand } from '#moduleMigration/verify/runProjectCommand.mjs';

export function applySystemMigrations(moduleDocuments, extractedPath) {
	const preVersionOneDocuments = moduleDocuments
		.filter(({ document }) => /^0\./.test(document._stats?.systemVersion ?? ''))
		.map(({ document }) => `${document.name} (saved with system ${document._stats.systemVersion})`);

	const documentsPath = path.join(extractedPath, 'documents-for-migration.json');
	fs.writeFileSync(documentsPath, JSON.stringify(moduleDocuments.map(({ document }) => document)));

	const runnerPath = path.join(
		projectPaths.root,
		'build/moduleMigration/readZip/runSystemMigrations.ts',
	);
	const isSuccessful = runProjectCommand('npx', ['tsx', `"${runnerPath}"`, `"${documentsPath}"`]);
	if (!isSuccessful)
		throw new MigrationError('The system migrations failed on the module documents.');

	const migratedDocuments = JSON.parse(fs.readFileSync(documentsPath, { encoding: 'utf-8' }));
	moduleDocuments.forEach((moduleDocument, index) => {
		moduleDocument.document = migratedDocuments[index];
	});

	return { preVersionOneDocuments };
}
