import { setTimeout as waitFor } from 'node:timers/promises';

import { ClassicLevel } from 'classic-level';

import { MigrationError } from '#moduleMigration/shared/MigrationError.mjs';

const MAXIMUM_ATTEMPTS = 8;

export async function openLevelDatabase(packPath) {
	let lastError = null;

	for (let attempt = 1; attempt <= MAXIMUM_ATTEMPTS; attempt += 1) {
		const database = new ClassicLevel(packPath, { keyEncoding: 'utf8', valueEncoding: 'json' });
		try {
			await database.open();
			return database;
		} catch (error) {
			lastError = error;
			await database.close().catch(() => {});
			await waitFor(attempt * 250);
		}
	}

	throw new MigrationError(`Could not open the pack at ${packPath}.`, [
		lastError?.cause?.message ?? lastError?.message,
	]);
}
