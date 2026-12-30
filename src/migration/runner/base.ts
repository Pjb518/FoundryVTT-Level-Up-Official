import type { MigrationBase } from '../MigrationBase.js';

interface CollectionDiff<T = any> {
	inserted: T[];
	deleted: string[];
	updated: T[];
}

interface MigrationRecord {
	version: number | null;
	type: string; // TODO: Update this to be better
	lastMigration: {
		schema: number | null;
		system: string;
		foundry: string;
	} | null;
}

class MigrationRunnerBase {
	migrations: MigrationBase[];

	static LATEST_MIGRATION_VERSION = 0.029;

	static RECOMMENDED_SAFE_VERSION = 0.022;

	static MINIMUM_SAFE_VERSION = 0.022;

	/** Lists caught migration errors, so the pack migration can report them */
	readonly errors: unknown[] = [];

	constructor(migrations?: MigrationBase[]) {
		if (!migrations) migrations = [];
		this.migrations = migrations.sort((a, b) => a.version - b.version);
	}

	needsMigration(currentVersion: number): boolean {
		return currentVersion < MigrationRunnerBase.LATEST_MIGRATION_VERSION;
	}

	diffCollection(original: any[], updated: any[]): CollectionDiff {
		const diffs: CollectionDiff = {
			inserted: [],
			deleted: [],
			updated: [],
		};

		const originalSources: Map<string, any> = new Map();
		original.forEach((source) => originalSources.set(source._id, source));

		updated.forEach((source) => {
			const originalSource = originalSources.get(source._id);
			if (originalSource) {
				if (JSON.stringify(originalSource) !== JSON.stringify(source)) {
					diffs.updated.push(source);
				}

				originalSources.delete(source._id);
			} else {
				diffs.inserted.push(source);
			}
		});

		originalSources.forEach((source) => diffs.deleted.push(source._id));

		return diffs;
	}

	async getUpdatedActor(actor: any, migrations: MigrationBase[]): Promise<any> {
		const actorData = foundry.utils.deepClone(actor);

		for (const migration of migrations) {
			try {
				await migration?.updateActor?.(actorData);

				for (const item of actorData.items) {
					try {
						await migration?.updateItem?.(item, actorData);
					} catch (e) {
						console.info(`Actor ${actorData.name} failed items update.`);
						console.error(e);
						this.errors.push(e);
					}

					for (const effect of item.effects) {
						try {
							await migration?.updateEffect?.(effect, item);
						} catch (e) {
							console.info(`Actor ${actorData.name} failed effects update on ${item.name}`);
							console.error(e);
							this.errors.push(e);
						}
					}
				}

				for (const effect of actorData.effects) {
					try {
						await migration.updateEffect?.(effect, actorData);
					} catch (e) {
						console.info(`Actor ${actorData.name} failed effects update.`);
						console.error(e);
						this.errors.push(e);
					}
				}
			} catch (e) {
				console.info(`Actor ${actorData.name} failed actor update.`);
				console.error(e);
				this.errors.push(e);
			}
		}

		if ('game' in globalThis) {
			const latestMigration = migrations.at(-1)!;
			actorData.system.migrationData ??= { version: null, lastMigration: null };
			this.#updateMigrationRecord(actorData.system.migrationData, latestMigration);

			for (const itemData of actorData.items) {
				itemData.system.migrationData ??= { version: null, previous: null };
				this.#updateMigrationRecord(itemData.system.migrationData, latestMigration);

				for (const effectData of itemData.effects) {
					effectData.system.migrationData ??= { version: null, previous: null };
					this.#updateMigrationRecord(effectData.system.migrationData, latestMigration);
				}
			}

			for (const effectData of actorData.effects) {
				effectData.system.migrationData ??= { version: null, previous: null };
				this.#updateMigrationRecord(effectData.system.migrationData, latestMigration);
			}
		}

		return actorData;
	}

	async getUpdatedItem(item: any, migrations: MigrationBase[]): Promise<any> {
		const itemData = foundry.utils.deepClone(item);

		try {
			for (const migration of migrations) {
				await migration?.updateItem?.(itemData);

				for (const effect of itemData.effects) {
					try {
						await migration?.updateEffect?.(effect, itemData);
					} catch (e) {
						console.info(`Item ${itemData.name} failed effects update.`);
						console.error(e);
						this.errors.push(e);
					}
				}
			}
		} catch (e) {
			console.info(`Item ${itemData.name} failed item update.`);
			console.error(e);
			this.errors.push(e);
		}

		if ('game' in globalThis) {
			const latestMigration = migrations.at(-1)!;
			itemData.system.migrationData ??= { version: null, lastMigration: null };
			this.#updateMigrationRecord(itemData.system.migration, latestMigration);

			for (const effectData of itemData.effects) {
				effectData.system.migrationData ??= { version: null, previous: null };
				this.#updateMigrationRecord(effectData.system.migrationData, latestMigration);
			}
		}

		return itemData;
	}

	async getUpdatedJournalEntry(source: any, migrations: MigrationBase[]): Promise<any> {
		const journalData = foundry.utils.deepClone(source);

		for (const migration of migrations) {
			try {
				await migration.updateJournalEntry?.(journalData);
			} catch (err) {
				console.error(err);
				this.errors.push(err);
			}
		}

		return journalData;
	}

	async getUpdatedTable(tableSource: any, migrations: MigrationBase[]): Promise<any> {
		const tableData = foundry.utils.deepClone(tableSource);

		for (const migration of migrations) {
			try {
				await migration.updateTable?.(tableData);
			} catch (err) {
				console.error(err);
				this.errors.push(err);
			}
		}

		return tableData;
	}

	async getUpdatedMacro(macroSource: any, migrations: MigrationBase[]): Promise<any> {
		const marcoData = foundry.utils.deepClone(macroSource);

		for (const migration of migrations) {
			try {
				await migration.updateMacro?.(marcoData);
			} catch (err) {
				console.error(err);
				this.errors.push(err);
			}
		}

		return marcoData;
	}

	async getUpdatedToken(token: any, migrations: MigrationBase[]): Promise<any> {
		const tokenData = token.toObject();

		for (const migration of migrations) {
			try {
				await migration.updateToken?.(tokenData, token.actor, token.scene);
			} catch (e) {
				console.info(`Token ${tokenData.name} failed token update on scene ${token.scene.id}.`);
				console.error(e);
				this.errors.push(e);
			}
		}

		return tokenData;
	}

	async getUpdatedUser(user: any, migrations: MigrationBase[]) {
		const userData = foundry.utils.deepClone(user);

		for (const migration of migrations) {
			try {
				await migration?.updateUser?.(userData);
			} catch (e) {
				console.info(`User ${userData.name} failed user update.`);
				console.error(e);
				this.errors.push(e);
			}
		}

		return userData;
	}

	#updateMigrationRecord(
		migration = {} as MigrationRecord,
		latestMigration: MigrationBase | null = null,
	) {
		if (!('game' in globalThis && latestMigration)) return;

		const fromVersion = typeof migration?.version === 'number' ? migration.version : null;
		migration.version = latestMigration?.version;

		migration.lastMigration = {
			schema: fromVersion,
			foundry: game.version,
			system: game.system.version,
		};
	}
}

export { MigrationRunnerBase };
