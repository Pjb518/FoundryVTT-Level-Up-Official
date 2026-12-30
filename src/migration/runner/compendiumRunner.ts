import fs from 'node:fs';

import { MigrationRunnerBase } from './base.ts';

interface MigrationFailure {
	filePath: string;
	error: unknown;
}

class MigrationRunnerCompendium extends MigrationRunnerBase {
	/** Pack documents were all at this version before they were stamped */
	static PACK_BASELINE_VERSION = 0.027;

	#isActor(doc: Record<string, any>): boolean {
		return 'system' in doc && doc.system && 'items' in doc && Array.isArray(doc.items);
	}

	#isEffect(doc: Record<string, any>): boolean {
		return 'statuses' in doc && 'system' in doc && !('items' in doc);
	}

	#isItem(doc: Record<string, any>): boolean {
		return (
			'system' in doc &&
			doc.system &&
			!this.#isActor(doc) &&
			!this.#isEffect(doc) &&
			!('text' in doc)
		);
	}

	#isJournal(doc: Record<string, any>): boolean {
		return 'pages' in doc;
	}

	#isRollTable(doc: Record<string, any>): boolean {
		return 'results' in doc;
	}

	/** Lists the documents in a file that record a version, embedded ones included */
	#getVersionedDocuments(doc: Record<string, any>): Record<string, any>[] {
		if (this.#isActor(doc)) {
			const items = doc.items.flatMap((i) => [i, ...(i.effects ?? [])]);
			return [doc, ...items, ...(doc.effects ?? [])];
		}

		if (this.#isEffect(doc)) return [doc];
		if (this.#isItem(doc)) return [doc, ...(doc.effects ?? [])];

		return [];
	}

	/** Returns the version of the oldest document in a file */
	#getSourceVersion(source: Record<string, any>): number {
		const baseline = MigrationRunnerCompendium.PACK_BASELINE_VERSION;
		const versions = this.#getVersionedDocuments(source).map((doc) =>
			// Raises stale stamps left from before the baseline
			Math.max(doc.system?.migrationData?.version ?? baseline, baseline),
		);

		return versions.length ? Math.min(...versions) : baseline;
	}

	#stampVersion(source: Record<string, any>): void {
		for (const doc of this.#getVersionedDocuments(source)) {
			doc.system ??= {};
			doc.system.migrationData = {
				...doc.system.migrationData,
				version: MigrationRunnerCompendium.LATEST_MIGRATION_VERSION,
			};
		}
	}

	/** Runs the migrations a file is missing, then stamps it with the latest version */
	async #migrateSource(source: Record<string, any>): Promise<Record<string, any>> {
		const version = this.#getSourceVersion(source);
		const runner = new MigrationRunnerCompendium(
			this.migrations.filter((m) => m.version > version),
		);
		const updated = foundry.utils.deepClone(await runner.getUpdatedSource(source));

		// Leaves failed files unstamped and unchanged, so the next run retries them
		if (runner.errors.length) throw runner.errors[0];

		this.#stampVersion(updated);

		return updated;
	}

	#getFiles(dirPath: string) {
		const filenames = fs.globSync(`${dirPath}/**/*.json`);
		const files = new Map<string, Record<string, any>>();
		const failures: MigrationFailure[] = [];

		for (const file of filenames) {
			let data: Record<string, any>;
			try {
				data = JSON.parse(fs.readFileSync(file, { encoding: 'utf-8' }).toString());
			} catch (err) {
				console.error(err);
				console.warn(`[ERROR] - ${file} failed to parse.`);
				failures.push({ filePath: file, error: err });
				continue;
			}

			files.set(file, data);
		}

		return { files, failures };
	}

	#toFixedJSON(source: Record<string, any>): string {
		const content = JSON.stringify(
			source,
			(key, value) => {
				if (key.startsWith('-=') || key.includes('.-=')) return;
				return value;
			},
			'\t',
		);

		return `${content}\n`;
	}

	async getUpdatedSource(source: Record<string, any>): Promise<Record<string, any>> {
		if (this.#isActor(source)) {
			const update = await this.getUpdatedActor(source, this.migrations);
			update.items = update.items.map((i) =>
				foundry.utils.mergeObject({}, i, { performDeletions: true }),
			);
			update.effects = update.effects.map((e) =>
				foundry.utils.mergeObject({}, e, { performDeletions: true }),
			);

			return foundry.utils.mergeObject(source, update, {
				inplace: false,
				performDeletions: true,
			});
		}

		if (this.#isEffect(source)) {
			const effect = foundry.utils.deepClone(source);

			for (const migration of this.migrations) {
				await migration?.updateEffect?.(effect as any, null as any);
			}

			return foundry.utils.mergeObject(source, effect, {
				inplace: false,
				performDeletions: true,
			});
		}

		if (this.#isItem(source)) {
			const update = await this.getUpdatedItem(source, this.migrations);
			update.effects = update.effects.map((e) =>
				foundry.utils.mergeObject({}, e, { performDeletions: true }),
			);

			return foundry.utils.mergeObject(source, update, {
				inplace: false,
				performDeletions: true,
			});
		}

		if (this.#isJournal(source)) {
			const update = await this.getUpdatedJournalEntry(source, this.migrations);
			return foundry.utils.mergeObject(source, update, {
				inplace: false,
				performDeletions: true,
			});
		}

		if (this.#isRollTable(source)) {
			const update = await this.getUpdatedTable(source, this.migrations);
			return foundry.utils.mergeObject(source, update, {
				inplace: false,
				performDeletions: true,
			});
		}

		return source;
	}

	// Returns every file that failed, so the caller can report and fail the run
	async runMigration(dirPath: string): Promise<MigrationFailure[]> {
		const { files, failures } = this.#getFiles(dirPath);

		for (const [filePath, source] of files.entries()) {
			let updated: Record<string, any>;
			try {
				updated = await this.#migrateSource(source);
			} catch (error) {
				console.error(error);
				console.warn(`[ERROR] - ${filePath} failed to migrate.`);
				failures.push({ filePath, error });
				continue;
			}

			// Write to file
			// This is for helpers.mjs
			if (!foundry.utils.objectsEqual(source, updated)) {
				fs.writeFileSync(filePath, this.#toFixedJSON(updated), {
					encoding: 'utf-8',
				});
			}
		}

		return failures;
	}
}

export type { MigrationFailure };
export { MigrationRunnerCompendium };
